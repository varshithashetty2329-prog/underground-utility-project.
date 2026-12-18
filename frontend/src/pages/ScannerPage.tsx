import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Cpu,
  Database,
  Eye,
  FileImage,
  Loader2,
  Play,
  Sliders,
  UploadCloud,
} from 'lucide-react';
import { BScanViewport } from '../components/BScanViewport';
import { DataSourceBadge } from '../components/SampleBadge';
import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  InferenceResult,
  NavTab,
  PlatformSettings,
  UploadedScan,
} from '../types/gpr';
import { computeDepthMeters, computeWaveVelocityMPerNs, formatBytes, formatDepth } from '../utils/physics';

interface ScannerPageProps {
  settings: PlatformSettings;
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  selectedDatasetMeta: DatasetScanMetadata | null;
  datasetScans: DatasetScanMetadata[];
  isLoadingDataset: boolean;
  isProcessingScan: boolean;
  latestInference: InferenceResult | null;
  isRunningInference: boolean;
  onUploadFile: (file: File) => void;
  onUpdateActiveScanParams: (patch: Partial<UploadedScan>) => void;
  onSelectDatasetScan: (scanId: string) => void;
  onProcessDatasetScan: (scanId: string) => Promise<void>;
  onRunInference: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
}

type VisualizationLayer =
  | 'original'
  | 'background_removed'
  | 'gain_enhanced'
  | 'energy_heatmap'
  | 'raw_bscan';

export const ScannerPage: React.FC<ScannerPageProps> = ({
  settings,
  health,
  activeScan,
  selectedDatasetMeta,
  datasetScans,
  isLoadingDataset,
  isProcessingScan,
  latestInference,
  isRunningInference,
  onUploadFile,
  onUpdateActiveScanParams,
  onSelectDatasetScan,
  onProcessDatasetScan,
  onRunInference,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeLayer, setActiveLayer] = useState<VisualizationLayer>('original');

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload a valid GPR B-scan image file (PNG, JPG, WEBP, BMP).');
      return;
    }
    setUploadError(null);
    setActiveLayer('original');
    onUploadFile(file);
  };

  const scanInference =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference
      : null;

  const visualizations = scanInference?.visualizations;

  const displayedImageUrl = useMemo(() => {
    if (!activeScan) return '';
    if (activeLayer === 'background_removed' && visualizations?.background_removed_data_url) {
      return visualizations.background_removed_data_url;
    }
    if (activeLayer === 'gain_enhanced' && visualizations?.gain_enhanced_data_url) {
      return visualizations.gain_enhanced_data_url;
    }
    if (activeLayer === 'energy_heatmap' && visualizations?.energy_heatmap_data_url) {
      return visualizations.energy_heatmap_data_url;
    }
    if (activeLayer === 'raw_bscan' && visualizations?.raw_bscan_data_url) {
      return visualizations.raw_bscan_data_url;
    }
    if (
      activeLayer === 'background_removed' &&
      visualizations?.contrast_enhanced_data_url
    ) {
      return visualizations.contrast_enhanced_data_url;
    }
    return activeScan.imageUrl;
  }, [activeScan, activeLayer, visualizations]);

  // Only overlay matrix-aligned bounding boxes when viewing matrix-aligned visualizations
  // (or on custom uploaded images where boxes are computed directly on the uploaded image)
  const detectionsForViewport = useMemo(() => {
    if (!scanInference) return [];
    if (activeScan?.isDatasetAsset && activeLayer === 'original') {
      // Original PNG includes matplotlib margins/axes; preprocessed views align 1:1 with the matrix
      return [];
    }
    return scanInference.detections;
  }, [scanInference, activeScan, activeLayer]);

  const velocity = activeScan
    ? computeWaveVelocityMPerNs(activeScan.dielectricConstant)
    : computeWaveVelocityMPerNs(settings.dielectricConstant);
  const maxDepth = activeScan
    ? computeDepthMeters(activeScan.timeWindowNs, activeScan.dielectricConstant)
    : computeDepthMeters(settings.timeWindowNs, settings.dielectricConstant);

  const isBusy = isRunningInference || isProcessingScan;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Dataset Selector + Custom Upload + Calibration + Processing */}
        <div className="space-y-5 xl:col-span-4">
          {/* Restored Dataset Selector */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">
                  1. Restored `gpr_dataset` Scans
                </h2>
              </div>
              <span className="font-mono text-[11px] text-cyan-300">
                {datasetScans.length} scans
              </span>
            </div>

            {isLoadingDataset ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                Loading `metadata.csv` scans...
              </div>
            ) : datasetScans.length > 0 ? (
              <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {datasetScans.map((scan) => {
                  const isSelected = activeScan?.datasetScanId === scan.scan_id;
                  return (
                    <button
                      key={scan.scan_id}
                      type="button"
                      onClick={() => {
                        setActiveLayer('original');
                        onSelectDatasetScan(scan.scan_id);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                        isSelected
                          ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100'
                          : 'border-slate-800 bg-navy-950/70 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-mono font-semibold text-cyan-300">
                          {scan.filename}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                          Depth {scan.depth_center_m.toFixed(2)}m · {scan.num_traces} traces ·{' '}
                          {scan.assets.h5_trace_count} H5
                        </div>
                      </div>
                      {scan.assets.npy_available && (
                        <span className="ml-2 shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                          NPY
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-xs text-amber-300/90">
                FastAPI offline ({settings.backendUrl}). Start backend to load the 10 B-scan files.
              </p>
            )}
          </div>

          {/* Custom Upload */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Or Upload Custom B-Scan</h2>
              <FileImage className="h-4 w-4 text-cyan-400" />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-slate-700 bg-navy-950/70 hover:border-cyan-500/50 hover:bg-navy-900/80'
              }`}
            >
              <UploadCloud className="h-5 w-5 text-cyan-300" />
              <p className="mt-2 text-xs font-medium text-slate-200">
                Drop PNG/JPG B-scan or click to browse
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>

            {uploadError && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {uploadError}
              </div>
            )}
          </div>

          {/* Scan Metadata & Calibration */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">2. Metadata & Calibration</h2>
              <Sliders className="h-4 w-4 text-cyan-400" />
            </div>

            {selectedDatasetMeta && activeScan?.isDatasetAsset && (
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-cyan-500/20 bg-navy-950/80 p-3 font-mono text-[11px]">
                <div>
                  <span className="text-slate-500">Object:</span>{' '}
                  <span className="text-slate-200">{selectedDatasetMeta.object_type}</span>
                </div>
                <div>
                  <span className="text-slate-500">Radius:</span>{' '}
                  <span className="text-slate-200">{selectedDatasetMeta.radius_m} m</span>
                </div>
                <div>
                  <span className="text-slate-500">Center Depth:</span>{' '}
                  <span className="text-cyan-300">
                    {selectedDatasetMeta.depth_center_m.toFixed(3)} m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Top Depth:</span>{' '}
                  <span className="text-cyan-300">
                    {selectedDatasetMeta.top_depth_m.toFixed(3)} m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Traces:</span>{' '}
                  <span className="text-slate-200">{selectedDatasetMeta.num_traces}</span>
                </div>
                <div>
                  <span className="text-slate-500">Samples:</span>{' '}
                  <span className="text-slate-200">{selectedDatasetMeta.samples}</span>
                </div>
              </div>
            )}

            {activeScan ? (
              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <div className="flex justify-between text-slate-300">
                    <span>Soil Dielectric Constant (εᵣ)</span>
                    <span className="font-mono text-cyan-300">
                      {activeScan.dielectricConstant.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={25}
                    step={0.5}
                    value={activeScan.dielectricConstant}
                    onChange={(e) =>
                      onUpdateActiveScanParams({ dielectricConstant: Number(e.target.value) })
                    }
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-cyan-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-navy-950/80 p-3 font-mono text-[11px]">
                  <div>
                    <div className="text-slate-500">Wave Velocity</div>
                    <div className="text-cyan-300">{velocity.toFixed(3)} m/ns</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Max Depth Window</div>
                    <div className="text-cyan-300">{formatDepth(maxDepth, settings.depthUnit)}</div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-400">
                Select a dataset scan or upload an image above.
              </p>
            )}
          </div>

          {/* Processing & Detection Trigger */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">3. Process & Detect</h2>
              <Cpu className="h-4 w-4 text-cyan-400" />
            </div>

            <p className="mt-2 text-xs text-slate-400">
              {health.yoloReadiness?.trained_weights_found
                ? 'Trained YOLO weights detected — inference will run Ultralytics YOLO.'
                : 'Runs GPR background removal, gain enhancement, energy mapping, and honest baseline region detection.'}
            </p>

            <div className="mt-4 space-y-2.5">
              {activeScan?.isDatasetAsset && activeScan.datasetScanId ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await onProcessDatasetScan(activeScan.datasetScanId!);
                    setActiveLayer('background_removed');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow-cyan transition hover:from-cyan-400 hover:to-blue-500 disabled:opacity-45"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing NPY / H5 Traces...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Process Scan & Run Baseline Detection
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!activeScan || isBusy}
                  onClick={onRunInference}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow-cyan transition hover:from-cyan-400 hover:to-blue-500 disabled:opacity-45"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing Image...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Run FastAPI Analysis
                    </>
                  )}
                </button>
              )}

              {scanInference && (
                <button
                  type="button"
                  onClick={() => onNavigate('ai-detection')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/35 bg-navy-900 px-4 py-2 text-xs font-medium text-cyan-200 hover:bg-navy-800"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Inspect Detection Regions ({scanInference.detections.length})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Viewport + Signal Processing Visualizations */}
        <div className="space-y-4 xl:col-span-8">
          {activeScan ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white">B-Scan Radargram Viewer</span>
                  <span className="font-mono text-xs text-slate-400">
                    {activeScan.width}×{activeScan.height}px
                    {activeScan.fileSizeBytes > 0
                      ? ` · ${formatBytes(activeScan.fileSizeBytes)}`
                      : ''}
                  </span>
                </div>

                <DataSourceBadge
                  source={
                    scanInference?.status === 'completed'
                      ? scanInference.source === 'fastapi_yolo'
                        ? 'fastapi_yolo'
                        : 'baseline'
                      : activeScan.isDatasetAsset
                      ? 'dataset'
                      : 'awaiting'
                  }
                />
              </div>

              {/* Layer Switcher when processed visualizations exist */}
              {visualizations && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-cyan-500/20 bg-navy-900/80 p-2">
                  <span className="px-2 font-mono text-[11px] text-slate-400">Layer:</span>
                  {[
                    { id: 'original', label: 'Original PNG' },
                    ...(visualizations.background_removed_data_url
                      ? [{ id: 'background_removed', label: 'Background Removed' }]
                      : []),
                    ...(visualizations.gain_enhanced_data_url
                      ? [{ id: 'gain_enhanced', label: 'Gain Enhanced' }]
                      : []),
                    ...(visualizations.energy_heatmap_data_url
                      ? [{ id: 'energy_heatmap', label: 'Energy Heatmap' }]
                      : []),
                    ...(visualizations.raw_bscan_data_url
                      ? [{ id: 'raw_bscan', label: 'Raw Matrix' }]
                      : []),
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveLayer(tab.id as VisualizationLayer)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        activeLayer === tab.id
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                          : 'bg-navy-950 text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              <BScanViewport
                imageUrl={displayedImageUrl}
                imageName={`${activeScan.name}${
                  activeLayer !== 'original' ? ` [${activeLayer}]` : ''
                }`}
                dielectricConstant={activeScan.dielectricConstant}
                timeWindowNs={activeScan.timeWindowNs}
                scanLengthM={activeScan.scanLengthM}
                depthUnit={settings.depthUnit}
                detections={detectionsForViewport}
              />

              {activeScan.isDatasetAsset &&
                activeLayer === 'original' &&
                scanInference &&
                scanInference.detections.length > 0 && (
                  <div className="rounded-lg border border-cyan-500/25 bg-navy-900/70 px-3 py-2 text-xs text-slate-300">
                    Tip: Switch layer to <strong>Background Removed</strong>,{' '}
                    <strong>Gain Enhanced</strong>, or <strong>Energy Heatmap</strong> above to
                    view matrix-aligned detection boxes without matplotlib axis margins.
                  </div>
                )}

              {/* 4-Panel Preprocessing Visualizations */}
              {visualizations && (
                <div className="panel-surface rounded-xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-cyan-400" />
                      <h3 className="text-sm font-semibold text-white">
                        Signal Preprocessing Visualizations
                      </h3>
                    </div>
                    {scanInference?.signalStats && (
                      <span className="font-mono text-[11px] text-slate-400">
                        Source: {scanInference.dataSource} · {scanInference.signalStats.samples}×
                        {scanInference.signalStats.traces} · RMS{' '}
                        {scanInference.signalStats.raw_rms.toFixed(1)} →{' '}
                        {scanInference.signalStats.bg_removed_rms.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        key: 'raw_bscan',
                        title: 'Raw Trace Matrix',
                        url: visualizations.raw_bscan_data_url,
                      },
                      {
                        key: 'background_removed',
                        title: 'Background Removed',
                        url: visualizations.background_removed_data_url,
                      },
                      {
                        key: 'gain_enhanced',
                        title: 'Time-Gain Enhanced',
                        url: visualizations.gain_enhanced_data_url,
                      },
                      {
                        key: 'energy_heatmap',
                        title: 'Energy Heatmap',
                        url: visualizations.energy_heatmap_data_url,
                      },
                    ]
                      .filter((p) => Boolean(p.url))
                      .map((panel) => (
                        <button
                          key={panel.key}
                          type="button"
                          onClick={() => setActiveLayer(panel.key as VisualizationLayer)}
                          className={`overflow-hidden rounded-lg border text-left transition ${
                            activeLayer === panel.key
                              ? 'border-cyan-400 bg-cyan-500/10'
                              : 'border-slate-800 bg-navy-950 hover:border-slate-600'
                          }`}
                        >
                          <img
                            src={panel.url}
                            alt={panel.title}
                            className="h-32 w-full object-cover"
                          />
                          <div className="px-2.5 py-2 font-mono text-[11px] text-slate-200">
                            {panel.title}
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {scanInference?.status === 'error' && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
                  <strong>Processing Error:</strong> {scanInference.errorMessage}
                </div>
              )}
            </>
          ) : (
            <div className="panel-surface flex min-h-[460px] flex-col items-center justify-center rounded-xl p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                <UploadCloud className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                Select a Restored Scan or Upload a B-Scan Image
              </h3>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">
                Choose any of the 10 B-scan files from <code className="font-mono">gpr_dataset</code>{' '}
                on the left to inspect its real metadata, HDF5 traces, and preprocessing layers.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
