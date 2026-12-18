import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Eye,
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
import { computeDepthMeters, computeWaveVelocityMPerNs, formatDepth } from '../utils/physics';

interface ScannerPageProps {
  settings: PlatformSettings;
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  selectedDatasetMeta: DatasetScanMetadata | null;
  datasetScans: DatasetScanMetadata[];
  isLoadingDataset: boolean;
  datasetError: string | null;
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
  datasetError,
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
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeLayer, setActiveLayer] = useState<VisualizationLayer>('original');

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a valid PNG, JPG, WEBP, or BMP image.');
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
    if (activeLayer === 'background_removed' && visualizations?.contrast_enhanced_data_url) {
      return visualizations.contrast_enhanced_data_url;
    }
    return activeScan.imageUrl;
  }, [activeScan, activeLayer, visualizations]);

  const detectionsForViewport = useMemo(() => {
    if (!scanInference) return [];
    if (activeScan?.isDatasetAsset && activeLayer === 'original') {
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
      {datasetError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{datasetError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Controls */}
        <div className="space-y-5 xl:col-span-4">
          {/* Simple Scan Selection Dropdown */}
          <div className="panel-surface rounded-xl p-5">
            <h2 className="text-sm font-semibold text-navy-900">1. Select GPR B-Scan</h2>
            <p className="mt-1 text-xs text-slate-500">
              Choose an image from <code className="font-mono">gpr_dataset</code> or upload your own.
            </p>

            {isLoadingDataset ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                Loading scan list from backend...
              </div>
            ) : datasetScans.length > 0 ? (
              <div className="mt-3 space-y-3">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700">Available B-Scan Images</span>
                  <select
                    value={activeScan?.datasetScanId ?? ''}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setActiveLayer('original');
                      onSelectDatasetScan(e.target.value);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-navy-900 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="" disabled>
                      -- Select a B-scan --
                    </option>
                    {datasetScans.map((scan) => (
                      <option key={scan.scan_id} value={scan.scan_id}>
                        {scan.filename} (Depth: {scan.depth_center_m.toFixed(2)} m)
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  {datasetScans.map((scan) => {
                    const selected = activeScan?.datasetScanId === scan.scan_id;
                    return (
                      <button
                        key={scan.scan_id}
                        type="button"
                        onClick={() => {
                          setActiveLayer('original');
                          onSelectDatasetScan(scan.scan_id);
                        }}
                        className={`truncate rounded-lg border px-2.5 py-1.5 text-left font-mono text-[11px] transition ${
                          selected
                            ? 'border-teal-400 bg-teal-50 font-semibold text-teal-800'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {scan.scan_id}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Backend offline. Start FastAPI to load the 10 dataset images.
              </div>
            )}

            {/* Custom Image Upload */}
            <div className="mt-4 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50/40"
              >
                <UploadCloud className="h-4 w-4 text-teal-600" />
                Upload Custom B-Scan Image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}
            </div>
          </div>

          {/* Scan Metadata */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-900">2. Scan Metadata</h2>
              <Sliders className="h-4 w-4 text-teal-600" />
            </div>

            {selectedDatasetMeta && activeScan?.isDatasetAsset ? (
              <dl className="mt-3 grid grid-cols-2 gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <div>
                  <dt className="text-[11px] text-slate-500">Object Type</dt>
                  <dd className="font-mono font-semibold text-navy-900">
                    {selectedDatasetMeta.object_type}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Pipe Radius</dt>
                  <dd className="font-mono font-semibold text-navy-900">
                    {selectedDatasetMeta.radius_m} m
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Center Depth</dt>
                  <dd className="font-mono font-semibold text-teal-700">
                    {selectedDatasetMeta.depth_center_m.toFixed(3)} m
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Top Depth</dt>
                  <dd className="font-mono font-semibold text-teal-700">
                    {selectedDatasetMeta.top_depth_m.toFixed(3)} m
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Traces / Samples</dt>
                  <dd className="font-mono text-navy-900">
                    {selectedDatasetMeta.num_traces} × {selectedDatasetMeta.samples}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Time Window</dt>
                  <dd className="font-mono text-navy-900">
                    {selectedDatasetMeta.time_window_ns.toFixed(2)} ns
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Select a dataset scan to view its simulation metadata.
              </p>
            )}

            {activeScan && (
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Soil Permittivity (εᵣ)</span>
                  <span className="font-mono font-semibold text-teal-700">
                    {activeScan.dielectricConstant.toFixed(1)} ({velocity.toFixed(3)} m/ns)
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
                  className="h-1.5 w-full cursor-pointer accent-teal-600"
                />
                <div className="text-[11px] text-slate-500">
                  Estimated depth window: {formatDepth(maxDepth, settings.depthUnit)}
                </div>
              </div>
            )}
          </div>

          {/* Preprocessing & Detection Action */}
          <div className="panel-surface rounded-xl p-5">
            <h2 className="text-sm font-semibold text-navy-900">3. Preprocessing & Analysis</h2>
            <p className="mt-1 text-xs text-slate-500">
              {health.yoloReadiness?.trained_weights_found
                ? 'Run trained YOLO inference on the selected scan.'
                : 'Runs mean-trace background removal, gain enhancement, reflection energy mapping, and baseline detection.'}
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
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing Scan...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Process Selected Scan
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!activeScan || isBusy}
                  onClick={onRunInference}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing Image...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Analyze Uploaded Image
                    </>
                  )}
                </button>
              )}

              {scanInference && (
                <button
                  type="button"
                  onClick={() => onNavigate('find-pipes')}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-navy-800 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5 text-teal-600" />
                  View Detection Details ({scanInference.detections.length})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Image Viewer & Preprocessing Layers */}
        <div className="space-y-4 xl:col-span-8">
          {activeScan ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-navy-900">B-Scan Visualization</h2>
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

              {visualizations && (
                <div className="panel-surface flex flex-wrap items-center gap-2 rounded-xl p-2.5">
                  <span className="px-2 text-xs font-medium text-slate-500">Preprocessing:</span>
                  {[
                    { id: 'original', label: 'Original PNG' },
                    ...(visualizations.background_removed_data_url
                      ? [{ id: 'background_removed', label: 'Background Removed' }]
                      : []),
                    ...(visualizations.gain_enhanced_data_url
                      ? [{ id: 'gain_enhanced', label: 'Gain Enhanced' }]
                      : []),
                    ...(visualizations.energy_heatmap_data_url
                      ? [{ id: 'energy_heatmap', label: 'Energy Map' }]
                      : []),
                    ...(visualizations.raw_bscan_data_url
                      ? [{ id: 'raw_bscan', label: 'Raw Matrix' }]
                      : []),
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveLayer(tab.id as VisualizationLayer)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        activeLayer === tab.id
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
                  activeLayer !== 'original' ? ` (${activeLayer})` : ''
                }`}
                dielectricConstant={activeScan.dielectricConstant}
                timeWindowNs={activeScan.timeWindowNs}
                scanLengthM={activeScan.scanLengthM}
                depthUnit={settings.depthUnit}
                detections={detectionsForViewport}
              />

              {visualizations && (
                <div className="panel-surface rounded-xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-teal-600" />
                      <h3 className="text-sm font-semibold text-navy-900">
                        Preprocessing Outputs
                      </h3>
                    </div>
                    {scanInference?.signalStats && (
                      <span className="font-mono text-xs text-slate-500">
                        Source: {scanInference.dataSource} · RMS{' '}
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
                              ? 'border-teal-500 ring-2 ring-teal-200'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <img
                            src={panel.url}
                            alt={panel.title}
                            className="h-32 w-full object-cover"
                          />
                          <div className="bg-slate-50 px-3 py-2 text-xs font-medium text-navy-900">
                            {panel.title}
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {scanInference?.status === 'error' && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                  <strong>Processing Error:</strong> {scanInference.errorMessage}
                </div>
              )}
            </>
          ) : (
            <div className="panel-surface flex min-h-[420px] flex-col items-center justify-center rounded-xl p-8 text-center">
              <UploadCloud className="h-10 w-10 text-teal-600" />
              <h3 className="mt-3 text-base font-semibold text-navy-900">No Scan Selected</h3>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Use the dropdown on the left to select one of the B-scan images from{' '}
                <code className="font-mono">gpr_dataset</code> or upload a custom image.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
