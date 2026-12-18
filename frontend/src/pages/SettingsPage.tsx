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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* FastAPI Backend Settings */}
        <div className="panel-surface rounded-xl p-5 xl:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-semibold text-navy-900">FastAPI Backend Connection</h2>
            </div>
            <button
              type="button"
              onClick={onCheckHealth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${health.state === 'checking' ? 'animate-spin' : ''}`}
              />
              Test Connection
            </button>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700">Backend URL</span>
              <input
                type="url"
                value={settings.backendUrl}
                onChange={(e) => onChangeSettings({ backendUrl: e.target.value })}
                placeholder="http://127.0.0.1:8000"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-navy-900 focus:border-teal-500 focus:outline-none"
              />
            </label>

            <div
              className={`rounded-xl border p-3.5 ${
                health.state === 'connected'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px] font-semibold">
                <span>Status: {health.state.toUpperCase()}</span>
                {health.latencyMs !== null && <span>Latency: {health.latencyMs} ms</span>}
              </div>
              <p className="mt-1 text-xs">{health.message}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Active FastAPI Endpoints
              </div>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-slate-700">
{`GET  ${settings.backendUrl}/health
GET  ${settings.backendUrl}/api/v1/scans
GET  ${settings.backendUrl}/api/v1/scans/{scan_id}/image
POST ${settings.backendUrl}/api/v1/scans/{scan_id}/process
POST ${settings.backendUrl}/api/v1/predict`}
              </pre>
            </div>
          </div>
        </div>

        {/* Model & Physics Settings */}
        <div className="space-y-6 xl:col-span-6">
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-teal-600" />
                <h2 className="text-sm font-semibold text-navy-900">YOLO Model Parameters</h2>
              </div>
              <button
                type="button"
                onClick={onResetSettings}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-navy-900"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <label className="block">
                <span className="font-medium text-slate-700">Expected Model Path</span>
                <input
                  type="text"
                  value={settings.modelWeightsPath}
                  onChange={(e) => onChangeSettings({ modelWeightsPath: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-navy-900 focus:border-teal-500 focus:outline-none"
                />
              </label>

              <div>
                <div className="flex justify-between text-slate-700">
                  <span>Confidence Threshold</span>
                  <span className="font-mono font-semibold text-teal-700">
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
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-teal-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-700">
                  <span>IoU Threshold</span>
                  <span className="font-mono font-semibold text-teal-700">
                    {settings.iouThreshold.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  value={settings.iouThreshold}
                  onChange={(e) =>
                    onChangeSettings({ iouThreshold: Number(e.target.value) })
                  }
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-teal-600"
                />
              </div>
            </div>
          </div>

          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Waves className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-semibold text-navy-900">GPR Physics Calibration</h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <label className="block">
                <span className="font-medium text-slate-700">Soil Dielectric Constant (εᵣ)</span>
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
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-navy-900 focus:border-teal-500 focus:outline-none"
                />
              </label>

              <div>
                <span className="font-medium text-slate-700">Depth Unit</span>
                <div className="mt-1 flex gap-2">
                  {(['m', 'ft'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => onChangeSettings({ depthUnit: unit })}
                      className={`flex-1 rounded-lg border py-2 font-mono text-xs font-medium ${
                        settings.depthUnit === unit
                          ? 'border-teal-500 bg-teal-50 text-teal-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {unit === 'm' ? 'Meters (m)' : 'Feet (ft)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-[11px] text-navy-800">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
              Wave Velocity: v = {velocity.toFixed(4)} m/ns
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
