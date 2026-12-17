import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  buildSamplePreviewDetections,
  DEFAULT_PLATFORM_SETTINGS,
  SAMPLE_PRESET_SCANS,
} from './data/sampleData';
import { AiDetectionPage } from './pages/AiDetectionPage';
import { DashboardPage } from './pages/DashboardPage';
import { DatasetManagerPage } from './pages/DatasetManagerPage';
import { MappingPage } from './pages/MappingPage';
import { ReportsPage } from './pages/ReportsPage';
import { ScannerPage } from './pages/ScannerPage';
import { SettingsPage } from './pages/SettingsPage';
import { checkFastApiHealth, runYoloInference } from './services/api';
import type {
  BackendHealthStatus,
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

  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [health, setHealth] = useState<BackendHealthStatus>({
    state: 'unknown',
    checkedAt: null,
    latencyMs: null,
    modelLoaded: false,
    modelPath: null,
    message: 'Click Test Connection to check Python FastAPI server.',
  });

  const [activeScan, setActiveScan] = useState<UploadedScan | null>(null);
  const [latestInference, setLatestInference] = useState<InferenceResult | null>(null);
  const [isRunningInference, setIsRunningInference] = useState(false);

  // Pre-generate default synthetic radargram for Dashboard sample visualization
  const dashboardSampleUrl = useMemo(() => {
    const preset = SAMPLE_PRESET_SCANS[0];
    return generateSyntheticBScanDataUrl(960, 540, preset.targets);
  }, []);

  const handleCheckHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, state: 'checking', message: 'Checking FastAPI server...' }));
    const res = await checkFastApiHealth(settings.backendUrl);
    setHealth(res);
  }, [settings.backendUrl]);

  // Run one initial non-blocking health check on mount
  useEffect(() => {
    void handleCheckHealth();
  }, [handleCheckHealth]);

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
          fileObject: file,
        };
        setActiveScan(newScan);
        setLatestInference({
          scanId: newScan.id,
          status: 'awaiting_backend',
          source: 'fastapi_yolo',
          modelName: settings.modelWeightsPath,
          inferenceTimeMs: null,
          timestamp: new Date().toISOString(),
          detections: [],
          errorMessage:
            'Image uploaded locally. Click "Run YOLO Prediction" to send to FastAPI.',
        });
      };
      img.src = objectUrl;
    },
    [settings.dielectricConstant, settings.timeWindowNs, settings.scanLengthM, settings.modelWeightsPath]
  );

  const handleLoadSamplePreset = useCallback(
    (presetId: string, goToTab?: NavTab) => {
      const preset = SAMPLE_PRESET_SCANS.find((p) => p.id === presetId) ?? SAMPLE_PRESET_SCANS[0];
      const dataUrl = generateSyntheticBScanDataUrl(960, 540, preset.targets);
      const sampleScan: UploadedScan = {
        id: preset.id,
        name: preset.name,
        imageUrl: dataUrl,
        width: 960,
        height: 540,
        uploadedAt: new Date().toISOString(),
        fileSizeBytes: 184320,
        dielectricConstant: preset.dielectricConstant,
        timeWindowNs: preset.timeWindowNs,
        scanLengthM: preset.scanLengthM,
        isSampleAsset: true,
      };
      setActiveScan(sampleScan);
      setLatestInference(null);
      if (goToTab) setActiveTab(goToTab);
    },
    []
  );

  const handleUpdateActiveScanParams = useCallback((patch: Partial<UploadedScan>) => {
    setActiveScan((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const handleRunInference = useCallback(async () => {
    if (!activeScan) return;
    setIsRunningInference(true);
    const result = await runYoloInference(activeScan, settings);
    setLatestInference(result);
    if (result.status === 'completed') {
      setHealth((prev) => ({
        ...prev,
        state: 'connected',
        modelLoaded: true,
        message: 'FastAPI inference responded successfully.',
      }));
    }
    setIsRunningInference(false);
  }, [activeScan, settings]);

  const handleLoadSamplePreviewOverlay = useCallback(() => {
    const preset =
      SAMPLE_PRESET_SCANS.find((p) => p.id === activeScan?.id) ?? SAMPLE_PRESET_SCANS[0];

    if (!activeScan) {
      const dataUrl = generateSyntheticBScanDataUrl(960, 540, preset.targets);
      const sampleScan: UploadedScan = {
        id: preset.id,
        name: preset.name,
        imageUrl: dataUrl,
        width: 960,
        height: 540,
        uploadedAt: new Date().toISOString(),
        fileSizeBytes: 184320,
        dielectricConstant: preset.dielectricConstant,
        timeWindowNs: preset.timeWindowNs,
        scanLengthM: preset.scanLengthM,
        isSampleAsset: true,
      };
      setActiveScan(sampleScan);
      setLatestInference({
        scanId: sampleScan.id,
        status: 'sample_preview',
        source: 'sample',
        modelName: 'Sample Reference Geometry (Not YOLO)',
        inferenceTimeMs: null,
        timestamp: new Date().toISOString(),
        detections: buildSamplePreviewDetections(preset),
      });
      return;
    }

    setLatestInference({
      scanId: activeScan.id,
      status: 'sample_preview',
      source: 'sample',
      modelName: 'Sample Reference Geometry (Not YOLO)',
      inferenceTimeMs: null,
      timestamp: new Date().toISOString(),
      detections: buildSamplePreviewDetections(preset),
    });
  }, [activeScan]);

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
                onNavigate={setActiveTab}
                onLoadSamplePreset={handleLoadSamplePreset}
              />
            )}

            {activeTab === 'scanner' && (
              <ScannerPage
                settings={settings}
                health={health}
                activeScan={activeScan}
                latestInference={latestInference}
                isRunningInference={isRunningInference}
                onUploadFile={handleUploadFile}
                onUpdateActiveScanParams={handleUpdateActiveScanParams}
                onLoadSamplePreset={(id) => handleLoadSamplePreset(id)}
                onRunInference={handleRunInference}
                onLoadSamplePreviewOverlay={handleLoadSamplePreviewOverlay}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'ai-detection' && (
              <AiDetectionPage
                settings={settings}
                activeScan={activeScan}
                latestInference={latestInference}
                isRunningInference={isRunningInference}
                onRunInference={handleRunInference}
                onLoadSamplePreviewOverlay={handleLoadSamplePreviewOverlay}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'mapping' && (
              <MappingPage
                settings={settings}
                activeScan={activeScan}
                latestInference={latestInference}
              />
            )}

            {activeTab === 'dataset' && <DatasetManagerPage />}

            {activeTab === 'reports' && (
              <ReportsPage
                settings={settings}
                activeScan={activeScan}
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
