import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  Layers,
  Loader2,
  Radar,
  RefreshCw,
  Search,
  Server,
  Waves,
} from 'lucide-react';
import { BScanViewport } from '../components/BScanViewport';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import { getDatasetScanImageUrl } from '../services/api';
import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  DatasetSummaryResponse,
  InferenceResult,
  NavTab,
  PlatformSettings,
  UploadedScan,
} from '../types/gpr';
import { computeWaveVelocityMPerNs } from '../utils/physics';

interface DashboardPageProps {
  settings: PlatformSettings;
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  samplePreviewUrl: string;
  datasetSummary: DatasetSummaryResponse | null;
  datasetScans: DatasetScanMetadata[];
  isLoadingDataset: boolean;
  datasetError: string | null;
  onRefreshDataset: () => void;
  onSelectDatasetScan: (scanId: string, goToTab?: NavTab) => void;
  onNavigate: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  settings,
  health,
  activeScan,
  latestInference,
  samplePreviewUrl,
  datasetSummary,
  datasetScans,
  isLoadingDataset,
  datasetError,
  onRefreshDataset,
  onSelectDatasetScan,
  onNavigate,
}) => {
  const [scanQuery, setScanQuery] = useState('');

  const waveVelocity = computeWaveVelocityMPerNs(settings.dielectricConstant);
  const hasConnectedDataset = health.state === 'connected' && datasetScans.length > 0;
  const yoloReady = datasetSummary?.yolo_readiness ?? health.yoloReadiness;
  const isLiveYolo =
    latestInference?.status === 'completed' && latestInference.source === 'fastapi_yolo';
  const isBaseline =
    latestInference?.status === 'completed' &&
    latestInference.source === 'baseline_signal_processing';

  const filteredScans = useMemo(() => {
    const q = scanQuery.trim().toLowerCase();
    if (!q) return datasetScans;
    return datasetScans.filter(
      (s) =>
        s.scan_id.toLowerCase().includes(q) ||
        s.filename.toLowerCase().includes(q) ||
        s.object_type.toLowerCase().includes(q)
    );
  }, [datasetScans, scanQuery]);

  // Choose what radargram to show in the Dashboard preview card
  const previewImageUrl = useMemo(() => {
    if (latestInference?.visualizations?.background_removed_data_url) {
      return latestInference.visualizations.background_removed_data_url;
    }
    if (activeScan?.imageUrl) return activeScan.imageUrl;
    if (hasConnectedDataset) {
      return getDatasetScanImageUrl(settings.backendUrl, datasetScans[0].scan_id);
    }
    return samplePreviewUrl;
  }, [
    latestInference,
    activeScan,
    hasConnectedDataset,
    settings.backendUrl,
    datasetScans,
    samplePreviewUrl,
  ]);

  const previewImageName = activeScan
    ? activeScan.name
    : hasConnectedDataset
    ? datasetScans[0].filename
    : 'Offline Sample Preview';

  const previewDetections =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference.detections
      : [];

  return (
    <div className="space-y-6">
      {/* Honest Status Banner */}
      {health.state === 'connected' ? (
        <SampleNoticeBanner
          variant="info"
          title="Connected to FastAPI Backend — Restored gpr_dataset Active"
          description={
            yoloReady?.trained_weights_found
              ? `Loaded ${datasetScans.length} B-scans from gpr_dataset with trained YOLO weights (${yoloReady.weight_files.join(', ')}).`
              : `Loaded ${datasetScans.length} simulated B-scan PNGs and ${datasetSummary?.h5_trace_count ?? 600} gprMax .h5 traces from gpr_dataset. No trained YOLO weights (.pt) or bounding-box labels exist yet—using transparent signal-energy baseline detection.`
          }
          action={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-navy-950 transition hover:bg-cyan-400"
              >
                <Radar className="h-3.5 w-3.5" />
                Open GPR Scanner
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dataset')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-navy-900 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-navy-800"
              >
                Inspect Dataset
              </button>
            </div>
          }
        />
      ) : (
        <SampleNoticeBanner
          title="FastAPI Backend Offline — Start Python Backend to Load gpr_dataset"
          description={
            datasetError ??
            `Cannot reach FastAPI at ${settings.backendUrl}. Start uvicorn backend.main:app to browse the 10 restored B-scans, 600 HDF5 traces, and preprocessing pipeline.`
          }
          action={
            <button
              type="button"
              onClick={onRefreshDataset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-amber-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Backend Connection
            </button>
          }
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              FastAPI Backend
            </span>
            <Server className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-xl font-bold text-white">
              {health.state === 'connected' ? 'Connected' : 'Offline'}
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
            {health.state === 'connected'
              ? `${settings.backendUrl} (${health.latencyMs ?? 0} ms)`
              : settings.backendUrl}
          </p>
          <div className="mt-3">
            <DataSourceBadge source={health.state === 'connected' ? 'dataset' : 'awaiting'} />
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Restored B-Scans
            </span>
            <Database className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {datasetSummary?.scan_count ?? datasetScans.length}
            </span>
            <span className="font-mono text-xs text-cyan-300">
              PNGs · {datasetSummary?.h5_trace_count ?? 0} .h5
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {datasetSummary
              ? `${datasetSummary.npy_count} .npy matrix, ${datasetSummary.gprmax_in_count} gprMax .in files`
              : 'Connect FastAPI to inspect gpr_dataset'}
          </p>
          <div className="mt-3">
            <DataSourceBadge source={hasConnectedDataset ? 'dataset' : 'awaiting'} />
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Detection Workflow
            </span>
            <Cpu className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-bold text-white">
              {yoloReady?.trained_weights_found ? 'YOLO Weights Active' : 'Baseline Signal Mode'}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            Weights: {yoloReady?.trained_weights_found ? yoloReady.weight_files[0] : '0 .pt found'} ·
            Labels: {yoloReady?.annotation_file_count ?? 0} .txt
          </p>
          <div className="mt-3">
            <DataSourceBadge
              source={yoloReady?.trained_weights_found ? 'fastapi_yolo' : 'baseline'}
            />
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Active Scan / Velocity
            </span>
            <Waves className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-cyan-300">
              {waveVelocity.toFixed(3)}
            </span>
            <span className="font-mono text-xs text-slate-400">m/ns</span>
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
            {activeScan ? `Active: ${activeScan.name}` : 'Select a scan below to process'}
          </p>
          <div className="mt-3">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="font-mono text-[11px] text-cyan-300 hover:underline"
            >
              Adjust soil parameters →
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: B-Scan Preview + Dataset / Workflow Readiness */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {activeScan
                  ? `Active B-Scan: ${activeScan.name}`
                  : hasConnectedDataset
                  ? `Restored Dataset Preview: ${datasetScans[0].filename}`
                  : 'Offline Preview'}
              </h2>
              <p className="text-xs text-slate-400">
                {isLiveYolo
                  ? 'Showing live YOLO detections returned by FastAPI.'
                  : isBaseline
                  ? 'Showing background-removed B-scan with baseline signal-energy regions (not ML).'
                  : 'Select any scan below or in GPR Scanner to generate background-removed and energy visualizations.'}
              </p>
            </div>
            <DataSourceBadge
              source={
                isLiveYolo
                  ? 'fastapi_yolo'
                  : isBaseline
                  ? 'baseline'
                  : hasConnectedDataset
                  ? 'dataset'
                  : 'sample'
              }
            />
          </div>

          <BScanViewport
            imageUrl={previewImageUrl}
            imageName={previewImageName}
            dielectricConstant={activeScan?.dielectricConstant ?? 6.0}
            timeWindowNs={activeScan?.timeWindowNs ?? 3.0}
            scanLengthM={activeScan?.scanLengthM ?? 0.24}
            depthUnit={settings.depthUnit}
            detections={previewDetections}
          />
        </div>

        <div className="space-y-6 xl:col-span-4">
          {/* Pipe Depth Range from metadata.csv */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">Dataset Depth Coverage</h2>
              </div>
              <DataSourceBadge source={hasConnectedDataset ? 'dataset' : 'awaiting'} />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Verified burial depths from <code className="font-mono">gpr_dataset/metadata.csv</code>{' '}
              (10 gprMax simulations, radius 0.01 m).
            </p>

            {datasetScans.length > 0 ? (
              <div className="mt-4 space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                {datasetScans.map((scan) => {
                  const pct = Math.min(100, Math.round((scan.depth_center_m / 0.12) * 100));
                  return (
                    <button
                      key={scan.scan_id}
                      type="button"
                      onClick={() => onSelectDatasetScan(scan.scan_id, 'scanner')}
                      className="w-full space-y-1 rounded-lg px-2 py-1 text-left hover:bg-navy-800/50"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-cyan-300">{scan.scan_id}</span>
                        <span className="font-mono text-[11px] text-slate-400">
                          center {scan.depth_center_m.toFixed(2)}m · top{' '}
                          {scan.top_depth_m.toFixed(2)}m
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-950">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-400">
                Start the FastAPI backend to load verified pipe depths from `metadata.csv`.
              </p>
            )}
          </div>

          {/* Honest Pipeline Status */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">ML & Pipeline Status</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li className="flex items-center justify-between rounded-lg bg-navy-950/70 px-3 py-2">
                <span>Dataset Loader (CSV/PNG/NPY/H5)</span>
                <span
                  className={`font-mono ${
                    hasConnectedDataset ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {hasConnectedDataset ? 'READY' : 'OFFLINE'}
                </span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-navy-950/70 px-3 py-2">
                <span>Baseline Signal Detector</span>
                <span className="font-mono text-cyan-300">AVAILABLE</span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-navy-950/70 px-3 py-2">
                <span>YOLO Annotations (`.txt`)</span>
                <span className="font-mono text-amber-300">
                  {yoloReady?.annotation_file_count ?? 0} FOUND
                </span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-navy-950/70 px-3 py-2">
                <span>Trained YOLO Weights (`.pt`)</span>
                <span
                  className={`font-mono ${
                    yoloReady?.trained_weights_found ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {yoloReady?.trained_weights_found ? 'LOADED' : 'NOT TRAINED'}
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('ai-detection')}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
            >
              View Detection Workflow
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Restored Dataset Table */}
      <div className="panel-surface overflow-hidden rounded-xl">
        <div className="flex flex-col gap-3 border-b border-cyan-500/15 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-white">
              Restored `gpr_dataset` Scan Inventory ({datasetScans.length})
            </h2>
            <DataSourceBadge source={hasConnectedDataset ? 'dataset' : 'awaiting'} />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={scanQuery}
                onChange={(e) => setScanQuery(e.target.value)}
                placeholder="Filter scans (e.g. 006)..."
                className="w-full rounded-lg border border-slate-700/80 bg-navy-950 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onRefreshDataset}
              className="rounded-lg border border-slate-700 bg-navy-950 p-1.5 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300"
              title="Refresh dataset list"
            >
              <RefreshCw className={`h-4 w-4 ${isLoadingDataset ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {isLoadingDataset ? (
          <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
            Loading scans from FastAPI...
          </div>
        ) : filteredScans.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {health.state === 'connected'
              ? 'No scans match your filter.'
              : 'Connect the FastAPI backend to load the 10 B-scans from gpr_dataset/metadata.csv.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-navy-950/70 font-mono text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3">Scan ID</th>
                  <th className="px-5 py-3">Object Type</th>
                  <th className="px-5 py-3">Traces × Samples</th>
                  <th className="px-5 py-3">Center / Top Depth</th>
                  <th className="px-5 py-3">Radius</th>
                  <th className="px-5 py-3">Assets</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredScans.map((row) => (
                  <tr key={row.scan_id} className="hover:bg-navy-800/40">
                    <td className="whitespace-nowrap px-5 py-3 font-mono font-semibold text-cyan-300">
                      {row.scan_id}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-200">
                      {row.object_type}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-300">
                      {row.num_traces} × {row.samples} ({row.time_window_ns.toFixed(2)} ns)
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-300">
                      {row.depth_center_m.toFixed(3)} m / {row.top_depth_m.toFixed(3)} m
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-300">
                      {row.radius_m.toFixed(3)} m
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-[11px]">
                      <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-cyan-200">
                        PNG
                      </span>{' '}
                      <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-blue-200">
                        {row.assets.h5_trace_count} H5
                      </span>{' '}
                      {row.assets.npy_available && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-200">
                          NPY
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectDatasetScan(row.scan_id, 'scanner')}
                        className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20"
                      >
                        Load & Process
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
