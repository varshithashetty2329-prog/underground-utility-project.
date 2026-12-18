import React, { useMemo, useState } from 'react';
import { CheckCircle2, Code2, Cpu, Filter, Play, UploadCloud } from 'lucide-react';
import { BScanViewport } from '../components/BScanViewport';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import type {
  BackendHealthStatus,
  InferenceResult,
  NavTab,
  PlatformSettings,
  UploadedScan,
  UtilityCategory,
  UtilityDetection,
} from '../types/gpr';
import { formatDepth, UTILITY_CATEGORIES, UTILITY_CATEGORY_LIST } from '../utils/physics';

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
  const [categoryFilter, setCategoryFilter] = useState<UtilityCategory | 'all'>('all');
  const [showSchema, setShowSchema] = useState(false);

  const detections = useMemo(() => {
    if (!latestInference) return [];
    if (categoryFilter === 'all') return latestInference.detections;
    return latestInference.detections.filter((d) => d.category === categoryFilter);
  }, [latestInference, categoryFilter]);

  const yoloReadiness = latestInference?.yoloReadiness ?? health.yoloReadiness;
  const isLiveYolo =
    latestInference?.status === 'completed' && latestInference.source === 'fastapi_yolo';
  const isBaseline =
    latestInference?.status === 'completed' &&
    latestInference.source === 'baseline_signal_processing';

  const displayImageUrl =
    latestInference?.visualizations?.background_removed_data_url ??
    latestInference?.visualizations?.contrast_enhanced_data_url ??
    activeScan?.imageUrl ??
    '';

  const expectedSchemaSnippet = JSON.stringify(
    {
      model_name: settings.modelWeightsPath,
      workflow_mode: 'yolo_model',
      inference_time_ms: 42,
      predictions: [
        {
          class_id: 0,
          class_name: 'metal_pipe',
          confidence: 0.91,
          bbox: [0.15, 0.42, 0.85, 0.72],
          bbox_format: 'normalized',
        },
      ],
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      {!isLiveYolo && (
        <SampleNoticeBanner
          variant="info"
          title={
            isBaseline
              ? 'Baseline Signal-Processing Detection Active (No Trained YOLO Weights Present)'
              : 'Detection Workflow Ready — No Trained YOLO Model Loaded Yet'
          }
          description={
            yoloReadiness?.status_message ??
            'No YOLO bounding-box labels (.txt) or trained .pt weights exist in gpr_dataset/models yet. The baseline detector identifies high-energy reflection regions via background subtraction without fabricating ML confidence scores.'
          }
          action={
            activeScan && (
              <button
                type="button"
                onClick={onProcessCurrentScan}
                disabled={isRunningInference}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {isRunningInference ? 'Processing...' : 'Run Detection Workflow'}
              </button>
            )
          }
        />
      )}

      {/* YOLO Readiness Structure Card */}
      <div className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">
              YOLO Training & Model Readiness Check
            </h2>
          </div>
          <DataSourceBadge
            source={isLiveYolo ? 'fastapi_yolo' : isBaseline ? 'baseline' : 'awaiting'}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-4">
          <div className="rounded-lg bg-navy-950/80 p-3">
            <div className="text-[10px] text-slate-500">TRAINED WEIGHTS (.pt)</div>
            <div
              className={`mt-1 font-semibold ${
                yoloReadiness?.trained_weights_found ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {yoloReadiness?.trained_weights_found
                ? yoloReadiness.weight_files.join(', ')
                : 'None (0 files)'}
            </div>
          </div>
          <div className="rounded-lg bg-navy-950/80 p-3">
            <div className="text-[10px] text-slate-500">YOLO ANNOTATIONS (.txt)</div>
            <div className="mt-1 font-semibold text-amber-300">
              {yoloReadiness?.annotation_file_count ?? 0} files
            </div>
          </div>
          <div className="rounded-lg bg-navy-950/80 p-3">
            <div className="text-[10px] text-slate-500">ACTIVE WORKFLOW</div>
            <div className="mt-1 font-semibold text-cyan-300">
              {yoloReadiness?.workflow_mode ?? 'baseline_signal_processing'}
            </div>
          </div>
          <div className="rounded-lg bg-navy-950/80 p-3">
            <div className="text-[10px] text-slate-500">FUTURE WEIGHTS PATH</div>
            <div className="mt-1 truncate text-slate-300">
              {yoloReadiness?.future_training_structure?.expected_weights ?? 'models/best.pt'}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="panel-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-medium text-slate-300">Filter Region Class:</span>
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              categoryFilter === 'all'
                ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-800 bg-navy-950 text-slate-400 hover:text-white'
            }`}
          >
            All ({latestInference?.detections.length ?? 0})
          </button>
          {UTILITY_CATEGORY_LIST.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                categoryFilter === cat.id
                  ? cat.badgeClass
                  : 'border-slate-800 bg-navy-950 text-slate-400 hover:text-white'
              }`}
            >
              {cat.shortName}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowSchema((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 font-mono text-xs text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
        >
          <Code2 className="h-3.5 w-3.5" />
          {showSchema ? 'Hide JSON Payload' : 'JSON Payload'}
        </button>
      </div>

      {/* Main Viewer + Detection Table */}
      {activeScan ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <BScanViewport
              imageUrl={displayImageUrl}
              imageName={`${activeScan.name} (${
                latestInference?.visualizations?.background_removed_data_url
                  ? 'Background Removed'
                  : 'Uploaded'
              })`}
              dielectricConstant={activeScan.dielectricConstant}
              timeWindowNs={activeScan.timeWindowNs}
              scanLengthM={activeScan.scanLengthM}
              depthUnit={settings.depthUnit}
              detections={detections}
              selectedDetectionId={selectedDetection?.id ?? null}
              onSelectDetection={setSelectedDetection}
            />
          </div>

          <div className="space-y-4 xl:col-span-5">
            <div className="panel-surface overflow-hidden rounded-xl">
              <div className="flex items-center justify-between border-b border-cyan-500/15 px-4 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-semibold text-white">
                    Detected Reflection Regions ({detections.length})
                  </h2>
                </div>
                {latestInference?.inferenceTimeMs !== null &&
                  latestInference?.inferenceTimeMs !== undefined && (
                    <span className="font-mono text-[11px] text-cyan-300">
                      {latestInference.inferenceTimeMs} ms
                    </span>
                  )}
              </div>

              {detections.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-medium text-slate-200">
                    Scan Not Processed Yet
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Click <strong>Run Detection Workflow</strong> above or process the scan from the
                    GPR Scanner page.
                  </p>
                </div>
              ) : (
                <div className="max-h-[500px] divide-y divide-slate-800/80 overflow-y-auto">
                  {detections.map((det) => {
                    const meta = UTILITY_CATEGORIES[det.category];
                    const isSelected = selectedDetection?.id === det.id;
                    return (
                      <button
                        key={det.id}
                        type="button"
                        onClick={() => setSelectedDetection(det)}
                        className={`w-full px-4 py-3.5 text-left transition ${
                          isSelected ? 'bg-cyan-500/10' : 'hover:bg-navy-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${meta.badgeClass}`}
                          >
                            {det.source === 'baseline_signal_processing'
                              ? 'Baseline Anomaly'
                              : meta.name}
                          </span>
                          {det.confidence !== null ? (
                            <span className="font-mono text-xs font-semibold text-emerald-300">
                              {(det.confidence * 100).toFixed(1)}% conf
                            </span>
                          ) : (
                            <span className="rounded bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] text-blue-200">
                              Conf: N/A (Baseline)
                            </span>
                          )}
                        </div>

                        <div className="mt-2 text-xs font-medium text-slate-200">{det.label}</div>

                        <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-400">
                          <div>
                            {det.signalEnergyZscore !== undefined ? (
                              <>
                                Peak Energy:{' '}
                                <span className="text-cyan-300">{det.signalEnergyZscore}σ</span>
                              </>
                            ) : (
                              <>
                                Depth:{' '}
                                <span className="text-cyan-300">
                                  {formatDepth(det.estimatedDepthM, settings.depthUnit)}
                                </span>
                              </>
                            )}
                          </div>
                          <div>
                            TWTT:{' '}
                            <span className="text-slate-200">{det.twoWayTravelTimeNs} ns</span>
                          </div>
                          <div>
                            Pos: <span className="text-slate-200">{det.lateralPositionM} m</span>
                          </div>
                        </div>

                        <div className="mt-1.5 font-mono text-[10px] text-slate-500">
                          BBox norm: [{det.bbox.x1.toFixed(2)}, {det.bbox.y1.toFixed(2)},{' '}
                          {det.bbox.x2.toFixed(2)}, {det.bbox.y2.toFixed(2)}]
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedDetection && (
              <div className="panel-surface rounded-xl p-4 text-xs">
                <div className="font-semibold text-white">Region Notes</div>
                <p className="mt-1 text-slate-400">
                  {selectedDetection.notes ?? 'Detected subsurface hyperbola reflection.'}
                </p>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onNavigate('reports')}
                    className="rounded-lg bg-cyan-500/15 px-3 py-1.5 font-medium text-cyan-200 hover:bg-cyan-500/25"
                  >
                    Generate Scan Report →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="panel-surface flex min-h-[340px] flex-col items-center justify-center rounded-xl p-8 text-center">
          <UploadCloud className="h-10 w-10 text-cyan-400" />
          <h3 className="mt-3 text-base font-semibold text-white">Select or Upload a B-Scan</h3>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Select one of the 10 restored <code className="font-mono">gpr_dataset</code> scans or
            upload a B-scan image in the GPR Scanner workspace first.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="mt-4 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-navy-950 hover:bg-cyan-400"
          >
            Go to GPR Scanner
          </button>
        </div>
      )}

      {showSchema && (
        <div className="panel-surface rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              {latestInference?.rawResponse
                ? 'Backend JSON Response'
                : 'Future YOLO Model JSON Contract (when models/*.pt exists)'}
            </h3>
            <span className="font-mono text-[11px] text-cyan-300">application/json</span>
          </div>
          <pre className="mt-3 max-h-96 overflow-auto rounded-lg border border-slate-800 bg-navy-950 p-4 font-mono text-xs text-cyan-200">
            {latestInference?.rawResponse
              ? JSON.stringify(latestInference.rawResponse, null, 2)
              : expectedSchemaSnippet}
          </pre>
        </div>
      )}
    </div>
  );
};
