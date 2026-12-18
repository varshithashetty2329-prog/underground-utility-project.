import { useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DEFAULT_PLATFORM_SETTINGS } from './data/sampleData';
import { DeveloperInfoPage } from './pages/DeveloperInfoPage';
import { FindPipesPage } from './pages/FindPipesPage';
import { HomePage } from './pages/HomePage';
import { MyResultsPage } from './pages/MyResultsPage';
import { ScanGalleryPage } from './pages/ScanGalleryPage';
import { ScanUndergroundPage } from './pages/ScanUndergroundPage';
import { UndergroundViewPage } from './pages/UndergroundViewPage';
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

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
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
    message: 'Checking scanning service...',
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
          err instanceof Error ? err.message : 'Unable to reach scanning service.'
        );
      } finally {
        setIsLoadingDataset(false);
      }
    },
    [settings.backendUrl, activeScan, handleSelectDatasetScan]
  );

  const handleCheckHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, state: 'checking', message: 'Checking backend...' }));
    const res = await checkFastApiHealth(settings.backendUrl);
    setHealth(res);
    if (res.state === 'connected') {
      await loadDatasetFromBackend(true);
    } else {
      setDatasetError(res.message);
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

  const handleStartAnalysis = useCallback(async () => {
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
            ? 'YOLO model prediction completed.'
            : 'Signal analysis completed.',
      }));
    }
    setIsRunningInference(false);
  }, [activeScan, settings, handleProcessDatasetScan]);

  const isBusy = isRunningInference || isProcessingScan;

  return (
    <div className="flex min-h-screen bg-slate-50 text-navy-900">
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
          <div className="mx-auto max-w-[1280px]">
            {activeTab === 'home' && (
              <HomePage
                health={health}
                scanCount={datasetScans.length}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'scan' && (
              <ScanUndergroundPage
                health={health}
                activeScan={activeScan}
                datasetScans={datasetScans}
                isLoadingDataset={isLoadingDataset}
                datasetError={datasetError}
                isBusy={isBusy}
                latestInference={latestInference}
                onUploadFile={handleUploadFile}
                onSelectDatasetScan={(id) => void handleSelectDatasetScan(id)}
                onStartAnalysis={handleStartAnalysis}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'gallery' && (
              <ScanGalleryPage
                backendUrl={settings.backendUrl}
                health={health}
                datasetScans={datasetScans}
                isLoadingDataset={isLoadingDataset}
                onSelectDatasetScan={(id, tab) => void handleSelectDatasetScan(id, tab)}
              />
            )}

            {activeTab === 'find-pipes' && (
              <FindPipesPage
                health={health}
                activeScan={activeScan}
                latestInference={latestInference}
                isBusy={isBusy}
                onStartAnalysis={handleStartAnalysis}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'underground-view' && (
              <UndergroundViewPage
                datasetScans={datasetScans}
                activeScan={activeScan}
                latestInference={latestInference}
                onSelectDatasetScan={(id, tab) => void handleSelectDatasetScan(id, tab)}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'my-results' && (
              <MyResultsPage
                activeScan={activeScan}
                latestInference={latestInference}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'developer-info' && (
              <DeveloperInfoPage
                settings={settings}
                onChangeSettings={(patch) =>
                  setSettings((prev) => ({ ...prev, ...patch }))
                }
                health={health}
                onCheckHealth={() => void handleCheckHealth()}
                datasetSummary={datasetSummary}
                datasetScans={datasetScans}
                latestInference={latestInference}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
