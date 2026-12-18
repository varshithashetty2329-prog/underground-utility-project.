import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DEFAULT_PLATFORM_SETTINGS, SAMPLE_PRESET_SCANS } from './data/sampleData';
import { AiDetectionPage } from './pages/AiDetectionPage';
import { DashboardPage } from './pages/DashboardPage';
import { DatasetManagerPage } from './pages/DatasetManagerPage';
import { MappingPage } from './pages/MappingPage';
import { ReportsPage } from './pages/ReportsPage';
import { ScannerPage } from './pages/ScannerPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  checkFastApiHealth,
  fetchDatasetScans,
  fetchDatasetSummary,
  fetchScanDetail,
  getDatasetScanImageUrl,
  processDatasetScan,
  runYoloInference,
} from './services/api';
import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  DatasetSummaryResponse,
  InferenceResult,
  NavTab,
  PlatformSettings,
  UploadedScan,
} from './types/gpr';
import { generateSyntheticBScanDataUrl } from './utils/bscanGenerator';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [settings, setSettings] = useState<PlatformSettings>({
    ...DEFAULT_PLATFORM_SETTINGS,
    dielectricConstant: 6.0,
    timeWindowNs: 3.0,
    scanLengthM: 0.24,
  });

  const [health, setHealth] = useState<BackendHealthStatus>({
    state: 'unknown',
    checkedAt: null,
    latencyMs: null,
    modelLoaded: false,
    modelPath: null,
    message: 'Checking Python FastAPI backend...',
  });

  const [datasetSummary, setDatasetSummary] = useState<DatasetSummaryResponse | null>(null);
  const [datasetScans, setDatasetScans] = useState<DatasetScanMetadata[]>([]);
  const [isLoadingDataset, setIsLoadingDataset] = useState(false);
  const [datasetError, setDatasetError] = useState<string | null>(null);
  const [selectedDatasetMeta, setSelectedDatasetMeta] = useState<DatasetScanMetadata | null>(null);

  const [activeScan, setActiveScan] = useState<UploadedScan | null>(null);
  const [latestInference, setLatestInference] = useState<InferenceResult | null>(null);
  const [isRunningInference, setIsRunningInference] = useState(false);
  const [isProcessingScan, setIsProcessingScan] = useState(false);

  // Offline fallback synthetic preview only used when FastAPI is unreachable
  const dashboardSampleUrl = useMemo(() => {
    const preset = SAMPLE_PRESET_SCANS[0];
    return generateSyntheticBScanDataUrl(960, 540, preset.targets);
  }, []);

  const handleSelectDatasetScan = useCallback(
    async (scanId: string, goToTab?: NavTab) => {
      if (goToTab) setActiveTab(goToTab);
      try {
        const detail = await fetchScanDetail(settings.backendUrl, scanId);
        setSelectedDatasetMeta(detail);

        const simCfg = (detail.simulation_config ?? {}) as Record<string, unknown>;
        const epsR = Number(simCfg.relative_permittivity ?? 6.0);
        const domainX = Number(simCfg.domain_x_m ?? 0.24);
        const imageUrl = getDatasetScanImageUrl(settings.backendUrl, scanId);

        setActiveScan({
          id: `dataset-${scanId}`,
          datasetScanId: scanId,
          isDatasetAsset: true,
          isSampleAsset: false,
          name: detail.filename,
          imageUrl,
          width: 1200,
          height: 750,
          uploadedAt: new Date().toISOString(),
          fileSizeBytes: 0,
          dielectricConstant: epsR,
          timeWindowNs: detail.time_window_ns,
          scanLengthM: domainX,
        });
        setLatestInference(null);
      } catch (err) {
        setDatasetError(err instanceof Error ? err.message : 'Failed to load scan details.');
      }
    },
    [settings.backendUrl]
  );

  const loadDatasetFromBackend = useCallback(
    async (autoSelectFirst = true) => {
      setIsLoadingDataset(true);
      setDatasetError(null);
      try {
        const [summary, scans] = await Promise.all([
          fetchDatasetSummary(settings.backendUrl),
          fetchDatasetScans(settings.backendUrl),
        ]);
        setDatasetSummary(summary);
        setDatasetScans(scans);
        if (autoSelectFirst && scans.length > 0 && !activeScan) {
          await handleSelectDatasetScan(scans[0].scan_id);
        }
      } catch (err) {
        setDatasetError(
          err instanceof Error ? err.message : 'Unable to fetch gpr_dataset from FastAPI.'
        );
      } finally {
        setIsLoadingDataset(false);
      }
    },
    [settings.backendUrl, activeScan, handleSelectDatasetScan]
  );

  const handleCheckHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, state: 'checking', message: 'Checking FastAPI server...' }));
    const res = await checkFastApiHealth(settings.backendUrl);
    setHealth(res);
    if (res.state === 'connected') {
      await loadDatasetFromBackend(true);
    }
  }, [settings.backendUrl, loadDatasetFromBackend]);

  useEffect(() => {
    void handleCheckHealth();
  }, [handleCheckHealth]);

  const handleProcessDatasetScan = useCallback(
    async (scanId: string) => {
      setIsProcessingScan(true);
      try {
        const meta =
          selectedDatasetMeta?.scan_id === scanId
            ? selectedDatasetMeta
            : await fetchScanDetail(settings.backendUrl, scanId);
        setSelectedDatasetMeta(meta);
        const result = await processDatasetScan(settings.backendUrl, scanId, meta);
        setLatestInference({
          ...result,
          scanId: `dataset-${scanId}`,
        });
      } finally {
        setIsProcessingScan(false);
      }
    },
    [settings.backendUrl, selectedDatasetMeta]
  );

  const handleUploadFile = useCallback(
    (file: File) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const newScan: UploadedScan = {
          id: `scan-${Date.now()}`,
          name: file.name,
          imageUrl: objectUrl,
          width: img.naturalWidth || 640,
          height: img.naturalHeight || 480,
          uploadedAt: new Date().toISOString(),
          fileSizeBytes: file.size,
          dielectricConstant: settings.dielectricConstant,
          timeWindowNs: settings.timeWindowNs,
          scanLengthM: settings.scanLengthM,
          isSampleAsset: false,
          isDatasetAsset: false,
          fileObject: file,
        };
        setSelectedDatasetMeta(null);
        setActiveScan(newScan);
        setLatestInference(null);
      };
      img.src = objectUrl;
    },
    [settings.dielectricConstant, settings.timeWindowNs, settings.scanLengthM]
  );

  const handleUpdateActiveScanParams = useCallback((patch: Partial<UploadedScan>) => {
    setActiveScan((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const handleRunInference = useCallback(async () => {
    if (!activeScan) return;
    if (activeScan.isDatasetAsset && activeScan.datasetScanId) {
      await handleProcessDatasetScan(activeScan.datasetScanId);
      return;
    }
    setIsRunningInference(true);
    const result = await runYoloInference(activeScan, settings);
    setLatestInference(result);
    if (result.status === 'completed') {
      setHealth((prev) => ({
        ...prev,
        state: 'connected',
        modelLoaded: result.source === 'fastapi_yolo',
        message:
          result.source === 'fastapi_yolo'
            ? 'FastAPI YOLO inference responded.'
            : 'FastAPI baseline signal detector responded.',
      }));
    }
    setIsRunningInference(false);
  }, [activeScan, settings, handleProcessDatasetScan]);

  return (
    <div className="flex min-h-screen bg-navy-950 text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        backendConnected={health.state === 'connected'}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeTab={activeTab}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onNavigate={setActiveTab}
          health={health}
          onCheckHealth={() => void handleCheckHealth()}
          activeScan={activeScan}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1440px]">
            {activeTab === 'dashboard' && (
              <DashboardPage
                settings={settings}
                health={health}
                activeScan={activeScan}
                latestInference={latestInference}
                samplePreviewUrl={dashboardSampleUrl}
                datasetSummary={datasetSummary}
                datasetScans={datasetScans}
                isLoadingDataset={isLoadingDataset}
                datasetError={datasetError}
                onRefreshDataset={() => void handleCheckHealth()}
                onSelectDatasetScan={(id, tab) => void handleSelectDatasetScan(id, tab)}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'scanner' && (
              <ScannerPage
                settings={settings}
                health={health}
                activeScan={activeScan}
                selectedDatasetMeta={selectedDatasetMeta}
                datasetScans={datasetScans}
                isLoadingDataset={isLoadingDataset}
                isProcessingScan={isProcessingScan}
                latestInference={latestInference}
                isRunningInference={isRunningInference}
                onUploadFile={handleUploadFile}
                onUpdateActiveScanParams={handleUpdateActiveScanParams}
                onSelectDatasetScan={(id) => void handleSelectDatasetScan(id)}
                onProcessDatasetScan={handleProcessDatasetScan}
                onRunInference={handleRunInference}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'ai-detection' && (
              <AiDetectionPage
                settings={settings}
                health={health}
                activeScan={activeScan}
                latestInference={latestInference}
                isRunningInference={isRunningInference || isProcessingScan}
                onProcessCurrentScan={handleRunInference}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'mapping' && (
              <MappingPage
                settings={settings}
                datasetScans={datasetScans}
                selectedScanId={activeScan?.datasetScanId ?? null}
                onSelectDatasetScan={(id) => void handleSelectDatasetScan(id, 'scanner')}
              />
            )}

            {activeTab === 'dataset' && (
              <DatasetManagerPage
                settings={settings}
                health={health}
                datasetSummary={datasetSummary}
                datasetScans={datasetScans}
                isLoadingDataset={isLoadingDataset}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsPage
                settings={settings}
                activeScan={activeScan}
                selectedDatasetMeta={selectedDatasetMeta}
                latestInference={latestInference}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsPage
                settings={settings}
                onChangeSettings={(patch) =>
                  setSettings((prev) => ({ ...prev, ...patch }))
                }
                onResetSettings={() => setSettings(DEFAULT_PLATFORM_SETTINGS)}
                health={health}
                onCheckHealth={() => void handleCheckHealth()}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
