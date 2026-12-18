import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  HardDrive,
  Loader2,
  Pencil,
  RefreshCw,
  Server,
} from 'lucide-react';
import { AnnotationStudio } from '../components/AnnotationStudio';
import { fetchH5Inspection } from '../services/api';
import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  DatasetSummaryResponse,
  H5InspectionResponse,
  InferenceResult,
  PlatformSettings,
} from '../types/gpr';

interface DeveloperInfoPageProps {
  settings: PlatformSettings;
  onChangeSettings: (patch: Partial<PlatformSettings>) => void;
  health: BackendHealthStatus;
  onCheckHealth: () => void;
  datasetSummary: DatasetSummaryResponse | null;
  datasetScans: DatasetScanMetadata[];
  latestInference: InferenceResult | null;
}

export const DeveloperInfoPage: React.FC<DeveloperInfoPageProps> = ({
  settings,
  onChangeSettings,
  health,
  onCheckHealth,
  datasetSummary,
  datasetScans,
  latestInference,
}) => {
  const [showStudio, setShowStudio] = useState(false);
  const [selectedH5Id, setSelectedH5Id] = useState<string>('metal_pipe_001');
  const [h5Info, setH5Info] = useState<H5InspectionResponse | null>(null);
  const [isLoadingH5, setIsLoadingH5] = useState(false);
  const [h5Error, setH5Error] = useState<string | null>(null);

  const yoloReady = datasetSummary?.yolo_readiness ?? health.yoloReadiness;
  const weightsFound = Boolean(yoloReady?.trained_weights_found);

  const handleInspectH5 = async (scanId: string) => {
    setSelectedH5Id(scanId);
    setIsLoadingH5(true);
    setH5Error(null);
    try {
      const info = await fetchH5Inspection(settings.backendUrl, scanId);
      setH5Info(info);
    } catch (err) {
      setH5Error(err instanceof Error ? err.message : 'Unable to inspect HDF5 traces.');
    } finally {
      setIsLoadingH5(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-600">
        <strong className="text-navy-900">Developer & Evaluator View:</strong> Technical metrics,
        YOLO model readiness, dataset inventories, HDF5 trace inspection, and FastAPI status live
        here so public-facing pages stay simple for general users.
      </div>

      {/* 1. YOLO Model & Training Status */}
      <div className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">YOLO Model & Detection Pipeline</h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
              weightsFound ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
            }`}
          >
            {weightsFound ? 'yolo_model' : 'baseline_signal_processing'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] text-slate-500">TRAINED WEIGHTS</div>
            <div className="mt-1 font-semibold text-navy-900">
              {weightsFound ? yoloReady?.weight_files.join(', ') : '0 (.pt missing)'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] text-slate-500">MODEL LOADED</div>
            <div className="mt-1 font-semibold text-navy-900">
              {health.modelLoaded ? 'True' : 'False'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] text-slate-500">PREPARED LABELS / DRAFTS</div>
            <div className="mt-1 font-semibold text-navy-900">
              {yoloReady?.annotation_file_count ?? 0} prepared ·{' '}
              {yoloReady?.draft_annotation_count ?? 0} drafts
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] text-slate-500">EVALUATION METRICS</div>
            <div className="mt-1 text-slate-600">
              {weightsFound ? 'Available after val run' : 'Not available (model untrained)'}
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-600">{yoloReady?.status_message}</p>
      </div>

      {/* 2. FastAPI & Preprocessing Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel-surface rounded-xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-bold text-navy-900">FastAPI Status & Configuration</h2>
            </div>
            <button
              type="button"
              onClick={onCheckHealth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${health.state === 'checking' ? 'animate-spin' : ''}`}
              />
              Check API
            </button>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700">Backend Base URL</span>
              <input
                type="url"
                value={settings.backendUrl}
                onChange={(e) => onChangeSettings({ backendUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-navy-900 focus:border-teal-500 focus:outline-none"
              />
            </label>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
              <div>
                State: <strong>{health.state}</strong> · Latency: {health.latencyMs ?? '—'} ms
              </div>
              <div className="mt-1">Message: {health.message}</div>
            </div>

            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
{`GET  /health
GET  /api/v1/dataset/summary
GET  /api/v1/scans
GET  /api/v1/scans/{scan_id}/image
POST /api/v1/scans/{scan_id}/process
POST /api/v1/predict
GET  /api/v1/annotations`}
            </pre>
          </div>
        </div>

        {/* Preprocessing & Signal Metrics */}
        <div className="panel-surface rounded-xl p-5 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">Preprocessing & Dataset Inventory</h2>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[10px] text-slate-500">PNGS</div>
              <div className="mt-1 font-bold text-navy-900">{datasetSummary?.png_count ?? 0}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[10px] text-slate-500">H5 TRACES</div>
              <div className="mt-1 font-bold text-navy-900">
                {datasetSummary?.h5_trace_count ?? 0}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[10px] text-slate-500">NPY / IN</div>
              <div className="mt-1 font-bold text-navy-900">
                {datasetSummary?.npy_count ?? 0} / {datasetSummary?.gprmax_in_count ?? 0}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-[10px] text-slate-500">LAST SOURCE</div>
              <div className="mt-1 font-bold text-teal-700">
                {latestInference?.dataSource ?? '—'}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="font-semibold text-navy-900">Signal Processing Pipeline</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Matrix assembly from gprMax HDF5 `rxs/rx1/Ez` traces (637 × 60)</li>
              <li>Mean-trace subtraction for direct air-ground wave suppression</li>
              <li>Linear time-varying gain compensation and smoothed energy thresholding</li>
              {latestInference?.signalStats && (
                <li className="font-mono text-teal-700">
                  Last run RMS: {latestInference.signalStats.raw_rms.toFixed(2)} →{' '}
                  {latestInference.signalStats.bg_removed_rms.toFixed(2)} (
                  {latestInference.inferenceTimeMs} ms)
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* 3. HDF5 Inspector + Annotation Studio Toggle */}
      <div className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">
              Dataset Technical Tools (HDF5 Inspector & YOLO Annotation Studio)
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowStudio((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5 text-teal-600" />
            {showStudio ? 'Hide Annotation Studio' : 'Open Annotation Studio'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <HardDrive className="h-4 w-4 text-slate-500" />
            <span className="font-medium text-slate-700">Inspect HDF5 Scan:</span>
          </div>
          <select
            value={selectedH5Id}
            onChange={(e) => void handleInspectH5(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-navy-900"
          >
            {(datasetScans.length > 0
              ? datasetScans
              : [{ scan_id: 'metal_pipe_001' } as DatasetScanMetadata]
            ).map((s) => (
              <option key={s.scan_id} value={s.scan_id}>
                {s.scan_id}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void handleInspectH5(selectedH5Id)}
            className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
          >
            Read H5 Headers
          </button>
        </div>

        {isLoadingH5 && (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
            Reading HDF5 trace metadata...
          </div>
        )}
        {h5Error && <p className="mt-3 text-xs text-red-600">{h5Error}</p>}
        {h5Info && (
          <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
            {JSON.stringify(h5Info, null, 2)}
          </pre>
        )}

        {showStudio && (
          <div className="mt-5 border-t border-slate-200 pt-5">
            <AnnotationStudio
              backendUrl={settings.backendUrl}
              backendConnected={health.state === 'connected'}
            />
          </div>
        )}
      </div>
    </div>
  );
};
