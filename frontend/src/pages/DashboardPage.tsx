import React from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  FileText,
  Layers,
  Loader2,
  MapPin,
  Radar,
  RefreshCw,
  Server,
} from 'lucide-react';
import { SampleNoticeBanner } from '../components/SampleBadge';
import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  DatasetSummaryResponse,
  InferenceResult,
  NavTab,
  UploadedScan,
} from '../types/gpr';

interface DashboardPageProps {
  backendUrl: string;
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  datasetSummary: DatasetSummaryResponse | null;
  datasetScans: DatasetScanMetadata[];
  isLoadingDataset: boolean;
  datasetError: string | null;
  onRefreshDataset: () => void;
  onSelectDatasetScan: (scanId: string, goToTab?: NavTab) => void;
  onNavigate: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  backendUrl,
  health,
  activeScan,
  latestInference,
  datasetSummary,
  datasetScans,
  isLoadingDataset,
  datasetError,
  onRefreshDataset,
  onSelectDatasetScan,
  onNavigate,
}) => {
  const isConnected = health.state === 'connected';
  const datasetConnected = Boolean(health.datasetAvailable && datasetSummary?.metadata_csv_present);
  const yoloReady = datasetSummary?.yolo_readiness ?? health.yoloReadiness;
  const yoloLoaded = Boolean(yoloReady?.trained_weights_found);

  return (
    <div className="space-y-6">
      {/* Connection / Readiness Banner */}
      {!isConnected ? (
        <SampleNoticeBanner
          variant="warning"
          title="FastAPI Backend Not Connected"
          description={
            datasetError ??
            `Unable to reach the backend at ${backendUrl}. Start the FastAPI server to load GPR scans and simulation traces.`
          }
          action={
            <button
              type="button"
              onClick={onRefreshDataset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Connection
            </button>
          }
        />
      ) : (
        <SampleNoticeBanner
          variant="info"
          title={
            yoloLoaded
              ? 'System Ready — FastAPI, Dataset, and YOLO Model Connected'
              : 'System Ready — Dataset Connected (Baseline Signal Processing Active)'
          }
          description={
            yoloLoaded
              ? `Loaded ${datasetScans.length} GPR scans and YOLO weights (${yoloReady?.weight_files.join(', ')}).`
              : `Loaded ${datasetScans.length} B-scan images and ${datasetSummary?.h5_trace_count ?? 0} simulation traces. YOLO model has not been trained yet; baseline signal processing is available.`
          }
          action={
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <Radar className="h-3.5 w-3.5" />
              Open GPR Scanner
            </button>
          }
        />
      )}

      {/* Core Status & Metrics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total GPR Scans</span>
            <Radar className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-navy-900">
            {isConnected ? datasetSummary?.scan_count ?? datasetScans.length : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {isConnected ? 'B-scan PNGs in gpr_dataset' : 'Connect backend to load'}
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Simulation Traces</span>
            <Layers className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-navy-900">
            {isConnected ? datasetSummary?.h5_trace_count ?? 0 : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {isConnected
              ? `${datasetSummary?.gprmax_in_count ?? 0} .in configs · ${datasetSummary?.npy_count ?? 0} .npy`
              : 'HDF5 trace files'}
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Dataset Status</span>
            <Database className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2.5">
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                datasetConnected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {datasetConnected ? 'Connected' : 'Unavailable'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {datasetConnected ? 'metadata.csv verified' : 'Waiting for backend'}
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Backend Status</span>
            <Server className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2.5">
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isConnected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {isConnected ? 'Online' : 'Offline'}
            </span>
          </div>
          <div className="mt-2 truncate font-mono text-[11px] text-slate-500">
            {isConnected ? `${health.latencyMs ?? 0} ms latency` : backendUrl}
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>YOLO Model Status</span>
            <Cpu className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2.5">
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                yoloLoaded
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-blue-50 text-blue-700'
              }`}
            >
              {yoloLoaded ? 'Loaded' : 'Not Trained Yet'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {yoloLoaded
              ? yoloReady?.weight_files[0]
              : 'Baseline signal processing active'}
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-navy-900">Quick Navigation</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              tab: 'scan' as NavTab,
              title: 'GPR Scanner',
              desc: 'Select a B-scan image, view metadata, and run signal preprocessing.',
              icon: Radar,
            },
            {
              tab: 'developer-info' as NavTab,
              title: 'Dataset Explorer',
              desc: 'Browse the 10 B-scans, metadata.csv, HDF5 traces, and annotations.',
              icon: Database,
            },
            {
              tab: 'find-pipes' as NavTab,
              title: 'AI Detection',
              desc: 'Check YOLO readiness and inspect baseline detection results.',
              icon: Cpu,
            },
            {
              tab: 'underground-view' as NavTab,
              title: 'Utility Mapping & Reports',
              desc: 'View verified pipe depth geometry or export scan reports.',
              icon: MapPin,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigate(card.tab)}
                className="panel-surface group flex flex-col justify-between rounded-xl p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/30"
              >
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-navy-900">{card.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.desc}</p>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 group-hover:translate-x-0.5 transition-transform">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Scan Activity */}
      <div className="panel-surface overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-600" />
            <div>
              <h2 className="text-sm font-semibold text-navy-900">
                Available Scans & Recent Activity
              </h2>
              <p className="text-xs text-slate-500">
                {activeScan
                  ? `Active scan in session: ${activeScan.name}${
                      latestInference?.status === 'completed'
                        ? ` (${latestInference.detections.length} region(s) detected)`
                        : ''
                    }`
                  : 'Select any scan below to open it in the GPR Scanner.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('my-results')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-800 hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5 text-teal-600" />
              View Reports
            </button>
            <button
              type="button"
              onClick={onRefreshDataset}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-navy-900"
              title="Refresh data"
            >
              <RefreshCw className={`h-4 w-4 ${isLoadingDataset ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {isLoadingDataset ? (
          <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
            Loading GPR scans from backend...
          </div>
        ) : datasetScans.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No scans loaded. Start the FastAPI backend and click Retry Connection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Scan Name</th>
                  <th className="px-5 py-3">Target Type</th>
                  <th className="px-5 py-3">Traces × Samples</th>
                  <th className="px-5 py-3">Center Depth</th>
                  <th className="px-5 py-3">Top Depth</th>
                  <th className="px-5 py-3">Session Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {datasetScans.map((row) => {
                  const isActive = activeScan?.datasetScanId === row.scan_id;
                  const isProcessed =
                    isActive && latestInference?.status === 'completed';

                  return (
                    <tr
                      key={row.scan_id}
                      className={isActive ? 'bg-teal-50/40' : 'hover:bg-slate-50'}
                    >
                      <td className="whitespace-nowrap px-5 py-3 font-mono font-semibold text-navy-900">
                        {row.filename}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">
                        {row.object_type}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-600">
                        {row.num_traces} × {row.samples}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-700">
                        {row.depth_center_m.toFixed(3)} m
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-700">
                        {row.top_depth_m.toFixed(3)} m
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {isProcessed ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                            Processed
                          </span>
                        ) : isActive ? (
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-700">
                            Selected
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            Ready ({row.assets.h5_trace_count} traces)
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectDatasetScan(row.scan_id, 'scan')}
                          className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 hover:bg-teal-100"
                        >
                          Open in Scanner
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
