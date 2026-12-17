import React, { useMemo, useState } from 'react';
import { Code2, Cpu, Filter, Play, Sparkles, UploadCloud } from 'lucide-react';
import { BScanViewport } from '../components/BScanViewport';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import type {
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
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  isRunningInference: boolean;
  onRunInference: () => Promise<void>;
  onLoadSamplePreviewOverlay: () => void;
  onNavigate: (tab: NavTab) => void;
}

export const AiDetectionPage: React.FC<AiDetectionPageProps> = ({
  settings,
  activeScan,
  latestInference,
  isRunningInference,
  onRunInference,
  onLoadSamplePreviewOverlay,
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

  const isLiveYolo =
    latestInference?.status === 'completed' && latestInference.source === 'fastapi_yolo';
  const isSampleOverlay = latestInference?.status === 'sample_preview';

  const expectedSchemaSnippet = JSON.stringify(
    {
      model_name: settings.modelWeightsPath,
      inference_time_ms: 42,
      image_width: activeScan?.width ?? 640,
      image_height: activeScan?.height ?? 640,
      predictions: [
        {
          class_id: 1,
          class_name: 'water_pipe',
          confidence: 0.91,
          bbox: [0.42, 0.38, 0.68, 0.61],
          bbox_format: 'normalized',
          estimated_depth_m: 1.24,
          twtt_ns: 24.8,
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
          title={
            isSampleOverlay
              ? 'Viewing Sample Reference Bounding Boxes (Not Real YOLO Output)'
              : 'Awaiting Live YOLO Model Predictions from FastAPI'
          }
          description={
            isSampleOverlay
              ? 'Confidence scores are intentionally omitted (N/A) because these boxes are illustrative sample geometry, not Colab-trained YOLO predictions.'
              : 'Once your Python FastAPI server returns predictions from POST /api/v1/predict, predicted utility categories, confidence scores, and bounding boxes will render automatically here.'
          }
          action={
            <div className="flex flex-wrap gap-2">
              {activeScan && (
                <button
                  type="button"
                  onClick={onRunInference}
                  disabled={isRunningInference}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isRunningInference ? 'Running...' : 'Query FastAPI YOLO'}
                </button>
              )}
              {!isSampleOverlay && (
                <button
                  type="button"
                  onClick={onLoadSamplePreviewOverlay}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-navy-900 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-navy-800"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Preview Sample Boxes
                </button>
              )}
            </div>
          }
        />
      )}

      {/* Top Controls */}
      <div className="panel-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-medium text-slate-300">Filter Class:</span>
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              categoryFilter === 'all'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'bg-navy-950 text-slate-400 border border-slate-800 hover:text-white'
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

        <div className="flex items-center gap-2">
          <DataSourceBadge
            source={isLiveYolo ? 'fastapi_yolo' : isSampleOverlay ? 'sample' : 'awaiting'}
          />
          <button
            type="button"
            onClick={() => setShowSchema((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 font-mono text-xs text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
          >
            <Code2 className="h-3.5 w-3.5" />
            {showSchema ? 'Hide API Schema' : 'JSON Schema'}
          </button>
        </div>
      </div>

      {/* Main Viewer + Detection Table */}
      {activeScan ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <BScanViewport
              imageUrl={activeScan.imageUrl}
              imageName={activeScan.name}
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
                  <Cpu className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-semibold text-white">
                    Detected Utility Targets ({detections.length})
                  </h2>
                </div>
                {latestInference?.inferenceTimeMs !== null &&
                  latestInference?.inferenceTimeMs !== undefined && (
                    <span className="font-mono text-[11px] text-emerald-300">
                      {latestInference.inferenceTimeMs} ms
                    </span>
                  )}
              </div>

              {detections.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-medium text-slate-200">
                    No YOLO Predictions Loaded for Current Scan
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Run inference against FastAPI from the GPR Scanner page or preview sample
                    reference bounding boxes to inspect the overlay layout.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('scanner')}
                      className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200"
                    >
                      Go to GPR Scanner
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80 max-h-[500px] overflow-y-auto">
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
                            {meta.name}
                          </span>
                          {det.confidence !== null ? (
                            <span className="font-mono text-xs font-semibold text-emerald-300">
                              {(det.confidence * 100).toFixed(1)}% conf
                            </span>
                          ) : (
                            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                              Conf: N/A (Sample)
                            </span>
                          )}
                        </div>

                        <div className="mt-2 text-xs font-medium text-slate-200">{det.label}</div>

                        <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-400">
                          <div>
                            Depth:{' '}
                            <span className="text-cyan-300">
                              {formatDepth(det.estimatedDepthM, settings.depthUnit)}
                            </span>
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
                <div className="font-semibold text-white">Selected Target Telemetry</div>
                <p className="mt-1 text-slate-400">
                  {selectedDetection.notes ?? 'Detected subsurface hyperbola reflection.'}
                </p>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onNavigate('reports')}
                    className="rounded-lg bg-cyan-500/15 px-3 py-1.5 font-medium text-cyan-200 hover:bg-cyan-500/25"
                  >
                    Include in Engineering Report →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="panel-surface flex min-h-[340px] flex-col items-center justify-center rounded-xl p-8 text-center">
          <UploadCloud className="h-10 w-10 text-cyan-400" />
          <h3 className="mt-3 text-base font-semibold text-white">
            Upload or Select a B-Scan First
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Load a GPR B-scan radargram in the GPR Scanner workspace to run YOLO detection or
            inspect sample reference bounding boxes.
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

      {/* FastAPI JSON Contract / Raw Payload Viewer */}
      {showSchema && (
        <div className="panel-surface rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              {latestInference?.rawResponse
                ? 'Live FastAPI YOLO JSON Response'
                : 'Expected FastAPI YOLO Response Contract (POST /api/v1/predict)'}
            </h3>
            <span className="font-mono text-[11px] text-cyan-300">application/json</span>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-navy-950 p-4 font-mono text-xs text-cyan-200">
            {latestInference?.rawResponse
              ? JSON.stringify(latestInference.rawResponse, null, 2)
              : expectedSchemaSnippet}
          </pre>
        </div>
      )}
    </div>
  );
};
