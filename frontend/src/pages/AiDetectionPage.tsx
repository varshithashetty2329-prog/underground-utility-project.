import React, { useMemo, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Cpu, Play, UploadCloud } from 'lucide-react';
import { BScanViewport } from '../components/BScanViewport';
import { DataSourceBadge } from '../components/SampleBadge';
import type {
  BackendHealthStatus,
  InferenceResult,
  NavTab,
  PlatformSettings,
  UploadedScan,
  UtilityDetection,
} from '../types/gpr';
import { formatDepth, UTILITY_CATEGORIES } from '../utils/physics';

interface AiDetectionPageProps {
  settings: PlatformSettings;
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  isRunningInference: boolean;
  onProcessCurrentScan: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
}

export const AiDetectionPage: React.FC<AiDetectionPageProps> = ({
  settings,
  health,
  activeScan,
  latestInference,
  isRunningInference,
  onProcessCurrentScan,
  onNavigate,
}) => {
  const [selectedDetection, setSelectedDetection] = useState<UtilityDetection | null>(null);

  const yoloReadiness = latestInference?.yoloReadiness ?? health.yoloReadiness;
  const weightsPresent = Boolean(yoloReadiness?.trained_weights_found);
  const isLiveYolo =
    latestInference?.status === 'completed' && latestInference.source === 'fastapi_yolo';
  const isBaseline =
    latestInference?.status === 'completed' &&
    latestInference.source === 'baseline_signal_processing';

  const detections = useMemo(() => {
    if (!latestInference || !activeScan || latestInference.scanId !== activeScan.id) {
      return [];
    }
    return latestInference.detections;
  }, [latestInference, activeScan]);

  const displayImageUrl =
    latestInference?.visualizations?.background_removed_data_url ??
    latestInference?.visualizations?.contrast_enhanced_data_url ??
    activeScan?.imageUrl ??
    '';

  return (
    <div className="space-y-6">
      {/* Clean Model Status Section */}
      <div className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-semibold text-navy-900">
              Detection & Model Status Overview
            </h2>
          </div>
          <DataSourceBadge source={weightsPresent ? 'fastapi_yolo' : 'baseline'} />
        </div>

        {!weightsPresent && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-semibold text-navy-900">
                  YOLO model has not been trained yet.
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  No trained <code className="font-mono">best.pt</code> weights are present in{' '}
                  <code className="font-mono">models/</code>. Baseline signal processing remains
                  available to analyze B-scans and locate high-energy reflection regions.
                </p>
              </div>
            </div>
            {activeScan && (
              <button
                type="button"
                onClick={onProcessCurrentScan}
                disabled={isRunningInference}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {isRunningInference ? 'Processing...' : 'Run Baseline Analysis'}
              </button>
            )}
          </div>
        )}

        {/* Three Distinct Status Cards */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>1. Baseline Signal Processing</span>
              <Activity className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Available & Active
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Uses mean-trace background subtraction and energy thresholding. Does not report ML
              confidence scores.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>2. YOLO Model Training Status</span>
              <Cpu className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  weightsPresent
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {weightsPresent ? 'Trained Weights Present' : 'Not Trained Yet'}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Prepared labels: {yoloReadiness?.annotation_file_count ?? 0} · Draft boxes:{' '}
              {yoloReadiness?.draft_annotation_count ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>3. YOLO Model Loading Status</span>
              <CheckCircle2 className="h-4 w-4 text-slate-500" />
            </div>
            <div className="mt-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  health.modelLoaded
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {health.modelLoaded ? 'Model Loaded' : 'Not Loaded (best.pt missing)'}
              </span>
            </div>
            <p className="mt-2 truncate font-mono text-[11px] text-slate-500">
              Expected path: {yoloReadiness?.future_training_structure?.expected_weights ?? 'models/best.pt'}
            </p>
          </div>
        </div>
      </div>

      {/* Active Scan Detection Results */}
      {activeScan ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <BScanViewport
              imageUrl={displayImageUrl}
              imageName={`${activeScan.name}${
                latestInference?.visualizations?.background_removed_data_url
                  ? ' (Background Removed)'
                  : ''
              }`}
              dielectricConstant={activeScan.dielectricConstant}
              timeWindowNs={activeScan.timeWindowNs}
              scanLengthM={activeScan.scanLengthM}
              depthUnit={settings.depthUnit}
              detections={detections}
              selectedDetectionId={selectedDetection?.id ?? null}
              onSelectDetection={setSelectedDetection}
            />
          </div>

          <div className="xl:col-span-5">
            <div className="panel-surface overflow-hidden rounded-xl">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
                <h3 className="text-sm font-semibold text-navy-900">
                  {isLiveYolo
                    ? `YOLO Predictions (${detections.length})`
                    : `Baseline Detected Regions (${detections.length})`}
                </h3>
                {latestInference?.inferenceTimeMs !== null &&
                  latestInference?.inferenceTimeMs !== undefined && (
                    <span className="font-mono text-xs text-slate-500">
                      {latestInference.inferenceTimeMs} ms
                    </span>
                  )}
              </div>

              {detections.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-medium text-navy-900">
                    No Analysis Run for This Scan Yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Click <strong>Run Baseline Analysis</strong> above or process the scan in the
                    GPR Scanner page.
                  </p>
                </div>
              ) : (
                <div className="max-h-[460px] divide-y divide-slate-100 overflow-y-auto">
                  {detections.map((det) => {
                    const meta = UTILITY_CATEGORIES[det.category];
                    const isSelected = selectedDetection?.id === det.id;
                    return (
                      <button
                        key={det.id}
                        type="button"
                        onClick={() => setSelectedDetection(det)}
                        className={`w-full px-4 py-3.5 text-left transition ${
                          isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            {isBaseline ? 'Baseline Signal Region' : meta.name}
                          </span>
                          {det.confidence !== null ? (
                            <span className="font-mono text-xs font-semibold text-emerald-700">
                              {(det.confidence * 100).toFixed(1)}% confidence
                            </span>
                          ) : (
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                              Confidence: N/A (No ML)
                            </span>
                          )}
                        </div>

                        <div className="mt-2 text-xs font-medium text-navy-900">{det.label}</div>

                        <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-600">
                          <div>
                            {det.signalEnergyZscore !== undefined ? (
                              <>
                                Energy:{' '}
                                <span className="font-semibold text-teal-700">
                                  {det.signalEnergyZscore}σ
                                </span>
                              </>
                            ) : (
                              <>
                                Depth:{' '}
                                <span className="font-semibold text-teal-700">
                                  {formatDepth(det.estimatedDepthM, settings.depthUnit)}
                                </span>
                              </>
                            )}
                          </div>
                          <div>TWTT: {det.twoWayTravelTimeNs} ns</div>
                          <div>Pos: {det.lateralPositionM} m</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="panel-surface flex min-h-[300px] flex-col items-center justify-center rounded-xl p-8 text-center">
          <UploadCloud className="h-10 w-10 text-teal-600" />
          <h3 className="mt-3 text-base font-semibold text-navy-900">No Scan Selected</h3>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Select a B-scan in the GPR Scanner page to view preprocessing and detection results.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Go to GPR Scanner
          </button>
        </div>
      )}
    </div>
  );
};
