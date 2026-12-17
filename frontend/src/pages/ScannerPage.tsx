import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Cpu,
  Eye,
  FileImage,
  Loader2,
  Play,
  Sliders,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { BScanViewport } from '../components/BScanViewport';
import { DataSourceBadge } from '../components/SampleBadge';
import { SAMPLE_PRESET_SCANS } from '../data/sampleData';
import type {
  BackendHealthStatus,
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
  latestInference: InferenceResult | null;
  isRunningInference: boolean;
  onUploadFile: (file: File) => void;
  onUpdateActiveScanParams: (patch: Partial<UploadedScan>) => void;
  onLoadSamplePreset: (presetId: string) => void;
  onRunInference: () => Promise<void>;
  onLoadSamplePreviewOverlay: () => void;
  onNavigate: (tab: NavTab) => void;
}

export const ScannerPage: React.FC<ScannerPageProps> = ({
  settings,
  health,
  activeScan,
  latestInference,
  isRunningInference,
  onUploadFile,
  onUpdateActiveScanParams,
  onLoadSamplePreset,
  onRunInference,
  onLoadSamplePreviewOverlay,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload a valid GPR B-scan image file (PNG, JPG, WEBP, BMP).');
      return;
    }
    setUploadError(null);
    onUploadFile(file);
  };

  const activeDetections =
    latestInference && latestInference.scanId === activeScan?.id
      ? latestInference.detections
      : [];

  const velocity = activeScan
    ? computeWaveVelocityMPerNs(activeScan.dielectricConstant)
    : computeWaveVelocityMPerNs(settings.dielectricConstant);
  const maxDepth = activeScan
    ? computeDepthMeters(activeScan.timeWindowNs, activeScan.dielectricConstant)
    : computeDepthMeters(settings.timeWindowNs, settings.dielectricConstant);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Upload + Calibration + YOLO Inference Controls */}
        <div className="space-y-5 xl:col-span-4">
          {/* Drag and Drop Upload */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">1. Upload B-Scan Radargram</h2>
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
              className={`mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-slate-700 bg-navy-950/70 hover:border-cyan-500/50 hover:bg-navy-900/80'
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-300">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-200">
                Drop GPR B-scan image here
              </p>
              <p className="mt-1 text-xs text-slate-400">
                or click to browse PNG, JPG, WEBP, BMP radargrams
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

            {/* Quick Sample Radargrams */}
            <div className="mt-4 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Synthetic Sample Presets
                </span>
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  DEMO
                </span>
              </div>
              <div className="mt-2 space-y-2">
                {SAMPLE_PRESET_SCANS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onLoadSamplePreset(preset.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition ${
                      activeScan?.id === preset.id
                        ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-100'
                        : 'border-slate-800 bg-navy-950/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-mono font-medium text-cyan-300">{preset.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{preset.description}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scan Physics Calibration */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">2. Radar Calibration</h2>
              <Sliders className="h-4 w-4 text-cyan-400" />
            </div>

            {activeScan ? (
              <div className="mt-4 space-y-3.5 text-xs">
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

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-slate-400">Time Window (ns)</span>
                    <input
                      type="number"
                      min={10}
                      max={200}
                      value={activeScan.timeWindowNs}
                      onChange={(e) =>
                        onUpdateActiveScanParams({
                          timeWindowNs: Math.max(5, Number(e.target.value) || 50),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-slate-400">Scan Length (m)</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      step={0.5}
                      value={activeScan.scanLengthM}
                      onChange={(e) =>
                        onUpdateActiveScanParams({
                          scanLengthM: Math.max(1, Number(e.target.value) || 10),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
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
                Upload a B-scan image or load a sample preset to configure dielectric velocity &
                depth scaling.
              </p>
            )}
          </div>

          {/* Prepare for YOLO Prediction */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">3. YOLO Inference Pipeline</h2>
              <Cpu className="h-4 w-4 text-cyan-400" />
            </div>

            <div className="mt-3 space-y-2 rounded-lg bg-navy-950/80 p-3 font-mono text-[11px] text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-500">Endpoint:</span>
                <span className="truncate text-cyan-300">{settings.backendUrl}/api/v1/predict</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Model Weights:</span>
                <span>{settings.modelWeightsPath}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Conf / IoU:</span>
                <span>
                  {settings.confidenceThreshold.toFixed(2)} / {settings.iouThreshold.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">FastAPI Status:</span>
                <span className={health.state === 'connected' ? 'text-emerald-400' : 'text-amber-300'}>
                  {health.state === 'connected' ? 'CONNECTED' : 'OFFLINE'}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={!activeScan || isRunningInference}
                onClick={onRunInference}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-glow-cyan transition hover:from-cyan-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isRunningInference ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending to FastAPI YOLO...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Run YOLO Prediction (FastAPI)
                  </>
                )}
              </button>

              {activeScan?.isSampleAsset && (
                <button
                  type="button"
                  onClick={onLoadSamplePreviewOverlay}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Preview Sample Overlay (Demo Only)
                </button>
              )}

              {latestInference && latestInference.scanId === activeScan?.id && (
                <button
                  type="button"
                  onClick={() => onNavigate('ai-detection')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/35 bg-navy-900 px-4 py-2 text-xs font-medium text-cyan-200 hover:bg-navy-800"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Open in AI Detection Inspector
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Uploaded Image Viewport & Inference Status */}
        <div className="space-y-4 xl:col-span-8">
          {activeScan ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white">B-Scan Radargram Viewer</span>
                  <span className="font-mono text-xs text-slate-400">
                    {activeScan.width}×{activeScan.height}px · {formatBytes(activeScan.fileSizeBytes)}
                  </span>
                </div>
                <DataSourceBadge
                  source={
                    latestInference?.status === 'completed' &&
                    latestInference.source === 'fastapi_yolo'
                      ? 'fastapi_yolo'
                      : latestInference?.status === 'sample_preview'
                      ? 'sample'
                      : 'awaiting'
                  }
                />
              </div>

              <BScanViewport
                imageUrl={activeScan.imageUrl}
                imageName={activeScan.name}
                dielectricConstant={activeScan.dielectricConstant}
                timeWindowNs={activeScan.timeWindowNs}
                scanLengthM={activeScan.scanLengthM}
                depthUnit={settings.depthUnit}
                detections={activeDetections}
              />

              {/* Inference Feedback Banner */}
              {latestInference && latestInference.scanId === activeScan.id && (
                <div
                  className={`rounded-xl border p-4 text-xs ${
                    latestInference.status === 'completed'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
                      : latestInference.status === 'sample_preview'
                      ? 'border-amber-400/35 bg-amber-500/10 text-amber-100'
                      : 'border-cyan-500/35 bg-navy-900/90 text-slate-200'
                  }`}
                >
                  {latestInference.status === 'completed' && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Live YOLO Inference Complete:</strong>{' '}
                        {latestInference.detections.length} utility target(s) returned by{' '}
                        <code className="font-mono">{latestInference.modelName}</code>
                        {latestInference.inferenceTimeMs !== null
                          ? ` in ${latestInference.inferenceTimeMs} ms`
                          : ''}
                        .
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('ai-detection')}
                        className="font-semibold text-emerald-300 underline"
                      >
                        View Bounding Boxes →
                      </button>
                    </div>
                  )}

                  {latestInference.status === 'sample_preview' && (
                    <div>
                      <strong>Sample Reference Overlay Active (Not Real AI):</strong> Showing
                      illustrative hyperbola boxes for layout verification. Connect your Python
                      FastAPI backend for real YOLO predictions.
                    </div>
                  )}

                  {(latestInference.status === 'awaiting_backend' ||
                    latestInference.status === 'error') && (
                    <div>
                      <strong>Ready for FastAPI Backend:</strong>{' '}
                      {latestInference.errorMessage ??
                        'Uploaded B-scan is staged locally. Start FastAPI at ' +
                          settings.backendUrl +
                          ' to run YOLO inference.'}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="panel-surface flex min-h-[460px] flex-col items-center justify-center rounded-xl p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                <UploadCloud className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                No GPR B-Scan Image Loaded
              </h3>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">
                Upload a GPR B-scan radargram image on the left to inspect depth scales, adjust
                dielectric calibration, and submit to your FastAPI + Colab YOLO backend—or load a
                synthetic sample preset to preview the interface.
              </p>
              <button
                type="button"
                onClick={() => onLoadSamplePreset(SAMPLE_PRESET_SCANS[0].id)}
                className="mt-5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                Load Synthetic Sample B-Scan
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
