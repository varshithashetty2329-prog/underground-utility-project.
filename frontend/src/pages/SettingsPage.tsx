import React from 'react';
import { CheckCircle2, Cpu, RefreshCw, RotateCcw, Server, Waves } from 'lucide-react';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/sampleData';
import type { BackendHealthStatus, PlatformSettings } from '../types/gpr';
import { computeWaveVelocityMPerNs } from '../utils/physics';

interface SettingsPageProps {
  settings: PlatformSettings;
  onChangeSettings: (patch: Partial<PlatformSettings>) => void;
  onResetSettings: () => void;
  health: BackendHealthStatus;
  onCheckHealth: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onChangeSettings,
  onResetSettings,
  health,
  onCheckHealth,
}) => {
  const velocity = computeWaveVelocityMPerNs(settings.dielectricConstant);

  const fastApiContract = `GET  ${settings.backendUrl}/health
     -> { "status": "ok", "model_loaded": true, "model_path": "${settings.modelWeightsPath}" }

POST ${settings.backendUrl}/api/v1/predict (multipart/form-data)
     fields: file, conf_threshold, iou_threshold, img_size,
             dielectric_constant, time_window_ns, scan_length_m
     -> { "model_name": "...", "inference_time_ms": 42, "predictions": [...] }`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* FastAPI Backend Integration */}
        <div className="panel-surface rounded-xl p-5 xl:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Python FastAPI Backend</h2>
            </div>
            <button
              type="button"
              onClick={onCheckHealth}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${health.state === 'checking' ? 'animate-spin' : ''}`}
              />
              Test Connection
            </button>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <label className="block">
              <span className="text-slate-300">FastAPI Base URL</span>
              <input
                type="url"
                value={settings.backendUrl}
                onChange={(e) => onChangeSettings({ backendUrl: e.target.value })}
                placeholder="http://127.0.0.1:8000"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </label>

            <div
              className={`rounded-xl border p-3.5 ${
                health.state === 'connected'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-slate-800 bg-navy-950/80 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold">
                  Status: {health.state.toUpperCase()}
                </span>
                {health.latencyMs !== null && <span>Latency: {health.latencyMs} ms</span>}
              </div>
              <p className="mt-1 text-xs opacity-90">{health.message}</p>
            </div>
          </div>

          <div className="mt-5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              API Contract Reference
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800 bg-navy-950 p-3.5 font-mono text-[11px] text-cyan-200">
              {fastApiContract}
            </pre>
          </div>
        </div>

        {/* Colab-Trained YOLO Model Settings */}
        <div className="space-y-6 xl:col-span-6">
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">
                  Colab-Trained YOLO Model Parameters
                </h2>
              </div>
              <button
                type="button"
                onClick={onResetSettings}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <label className="block">
                <span className="text-slate-300">Weights Artifact Path (in `models/`)</span>
                <input
                  type="text"
                  value={settings.modelWeightsPath}
                  onChange={(e) => onChangeSettings({ modelWeightsPath: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </label>

              <div>
                <div className="flex justify-between text-slate-300">
                  <span>Confidence Threshold</span>
                  <span className="font-mono text-cyan-300">
                    {settings.confidenceThreshold.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.95}
                  step={0.05}
                  value={settings.confidenceThreshold}
                  onChange={(e) =>
                    onChangeSettings({ confidenceThreshold: Number(e.target.value) })
                  }
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-cyan-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-300">
                  <span>NMS IoU Threshold</span>
                  <span className="font-mono text-cyan-300">
                    {settings.iouThreshold.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  value={settings.iouThreshold}
                  onChange={(e) => onChangeSettings({ iouThreshold: Number(e.target.value) })}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-cyan-400"
                />
              </div>

              <div>
                <span className="text-slate-300">Inference Image Size</span>
                <div className="mt-1.5 flex gap-2">
                  {([640, 1280] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onChangeSettings({ inputSize: sz })}
                      className={`flex-1 rounded-lg border py-2 font-mono text-xs ${
                        settings.inputSize === sz
                          ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-700 bg-navy-950 text-slate-400'
                      }`}
                    >
                      {sz} × {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* GPR Physics Calibration */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Waves className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Default GPR Physics & Units</h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <label className="block">
                <span className="text-slate-400">Default Soil Dielectric (εᵣ)</span>
                <input
                  type="number"
                  step={0.5}
                  min={1}
                  max={30}
                  value={settings.dielectricConstant}
                  onChange={(e) =>
                    onChangeSettings({
                      dielectricConstant: Math.max(
                        1,
                        Number(e.target.value) || DEFAULT_PLATFORM_SETTINGS.dielectricConstant
                      ),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-white focus:border-cyan-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-slate-400">Antenna Frequency (MHz)</span>
                <select
                  value={settings.antennaFreqMhz}
                  onChange={(e) => onChangeSettings({ antennaFreqMhz: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value={250}>250 MHz (Deep Utilities)</option>
                  <option value={400}>400 MHz (Standard Utility)</option>
                  <option value={900}>900 MHz (Shallow / Rebar)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-slate-400">Default Time Window (ns)</span>
                <input
                  type="number"
                  min={10}
                  max={200}
                  value={settings.timeWindowNs}
                  onChange={(e) =>
                    onChangeSettings({ timeWindowNs: Math.max(5, Number(e.target.value) || 50) })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-white focus:border-cyan-400 focus:outline-none"
                />
              </label>

              <div className="block">
                <span className="text-slate-400">Depth Display Unit</span>
                <div className="mt-1 flex gap-2">
                  {(['m', 'ft'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => onChangeSettings({ depthUnit: unit })}
                      className={`flex-1 rounded-lg border py-2 font-mono text-xs ${
                        settings.depthUnit === unit
                          ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-700 bg-navy-950 text-slate-400'
                      }`}
                    >
                      {unit === 'm' ? 'Meters (m)' : 'Feet (ft)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-lg bg-navy-950/80 px-3 py-2.5 font-mono text-[11px] text-cyan-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
              Computed EM Wave Velocity: v = {velocity.toFixed(4)} m/ns
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
