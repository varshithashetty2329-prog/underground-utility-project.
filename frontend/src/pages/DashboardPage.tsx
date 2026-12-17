import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Layers,
  Radar,
  Search,
  Server,
  Waves,
} from 'lucide-react';
import { BScanViewport } from '../components/BScanViewport';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import {
  buildSamplePreviewDetections,
  SAMPLE_CATEGORY_BREAKDOWN,
  SAMPLE_PRESET_SCANS,
  SAMPLE_SCAN_HISTORY,
} from '../data/sampleData';
import type {
  BackendHealthStatus,
  InferenceResult,
  NavTab,
  PlatformSettings,
  UploadedScan,
} from '../types/gpr';
import { computeWaveVelocityMPerNs, UTILITY_CATEGORIES } from '../utils/physics';

interface DashboardPageProps {
  settings: PlatformSettings;
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  samplePreviewUrl: string;
  onNavigate: (tab: NavTab) => void;
  onLoadSamplePreset: (presetId: string, goToTab?: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  settings,
  health,
  activeScan,
  latestInference,
  samplePreviewUrl,
  onNavigate,
  onLoadSamplePreset,
}) => {
  const [historyQuery, setHistoryQuery] = useState('');

  const waveVelocity = computeWaveVelocityMPerNs(settings.dielectricConstant);
  const hasLiveInference =
    latestInference?.status === 'completed' && latestInference.source === 'fastapi_yolo';

  const previewPreset = SAMPLE_PRESET_SCANS[0];
  const previewDetections = useMemo(() => {
    if (hasLiveInference && latestInference) return latestInference.detections;
    return buildSamplePreviewDetections(previewPreset);
  }, [hasLiveInference, latestInference, previewPreset]);

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return SAMPLE_SCAN_HISTORY;
    return SAMPLE_SCAN_HISTORY.filter(
      (item) =>
        item.scanCode.toLowerCase().includes(q) ||
        item.corridorName.toLowerCase().includes(q) ||
        item.primaryCategories.some((c) => UTILITY_CATEGORIES[c].name.toLowerCase().includes(q))
    );
  }, [historyQuery]);

  const maxCategoryCount = Math.max(...SAMPLE_CATEGORY_BREAKDOWN.map((c) => c.sampleCount));

  return (
    <div className="space-y-6">
      {/* Explicit Sample / Pre-Integration Notice */}
      <SampleNoticeBanner
        title={
          health.state === 'connected'
            ? 'FastAPI Backend Connected — Dashboard Reference Metrics Use Sample Data Until Live Scans Are Logged'
            : 'Pre-Integration Mode — Displaying Synthetic Sample Data Only'
        }
        description="Statistics, scan history, and reference radargrams below are illustrative sample data for interface verification. No model accuracy metrics or real-world detections are fabricated."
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
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-navy-900/90 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-navy-800"
            >
              Configure FastAPI
            </button>
          </div>
        }
      />

      {/* Project Overview + KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              FastAPI & YOLO Engine
            </span>
            <Server className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-xl font-bold text-white">
              {health.state === 'connected' ? 'Connected' : 'Ready / Standby'}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400 truncate">
            {health.state === 'connected'
              ? `${settings.backendUrl} (${health.latencyMs ?? 0} ms)`
              : `Target: ${settings.backendUrl}`}
          </p>
          <div className="mt-3">
            <DataSourceBadge source={health.state === 'connected' ? 'fastapi_yolo' : 'awaiting'} />
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Sample Scans Cataloged
            </span>
            <Layers className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{SAMPLE_SCAN_HISTORY.length}</span>
            <span className="font-mono text-xs text-amber-300">Sample Corridors</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            57.5 m total sample survey length across 3 antenna bands
          </p>
          <div className="mt-3">
            <DataSourceBadge source="sample" />
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Active Scan Session
            </span>
            <Cpu className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-xl font-bold text-white">
              {hasLiveInference
                ? `${latestInference?.detections.length ?? 0} Detections`
                : activeScan
                ? 'Image Staged'
                : 'Sample Ready'}
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
            {activeScan ? activeScan.name : 'No user scan uploaded yet'}
          </p>
          <div className="mt-3">
            <DataSourceBadge source={hasLiveInference ? 'fastapi_yolo' : 'awaiting'} />
          </div>
        </div>

        <div className="panel-surface rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              GPR Velocity Calibration
            </span>
            <Waves className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-cyan-300">
              {waveVelocity.toFixed(3)}
            </span>
            <span className="font-mono text-xs text-slate-400">m/ns</span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            Soil εᵣ = {settings.dielectricConstant.toFixed(1)} · Antenna {settings.antennaFreqMhz} MHz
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

      {/* Main Grid: Detection Visualization + Utility Categories */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Detection Visualization */}
        <div className="space-y-3 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {hasLiveInference
                  ? 'Latest Live YOLO Detection Radargram'
                  : 'Detection Visualization (Sample Reference Radargram)'}
              </h2>
              <p className="text-xs text-slate-400">
                {hasLiveInference
                  ? 'Rendered from FastAPI YOLOv8 prediction payload.'
                  : 'Synthetic GPR hyperbola profiles showing how YOLO bounding boxes & depth overlays render.'}
              </p>
            </div>
            <DataSourceBadge source={hasLiveInference ? 'fastapi_yolo' : 'sample'} />
          </div>

          <BScanViewport
            imageUrl={hasLiveInference && activeScan ? activeScan.imageUrl : samplePreviewUrl}
            imageName={
              hasLiveInference && activeScan ? activeScan.name : previewPreset.name
            }
            dielectricConstant={
              hasLiveInference && activeScan
                ? activeScan.dielectricConstant
                : previewPreset.dielectricConstant
            }
            timeWindowNs={
              hasLiveInference && activeScan ? activeScan.timeWindowNs : previewPreset.timeWindowNs
            }
            scanLengthM={
              hasLiveInference && activeScan ? activeScan.scanLengthM : previewPreset.scanLengthM
            }
            depthUnit={settings.depthUnit}
            detections={previewDetections}
          />
        </div>

        {/* Utility Categories + Project Readiness */}
        <div className="space-y-6 xl:col-span-4">
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Utility Class Taxonomy</h2>
              <DataSourceBadge source="sample" />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Sample reference distribution across the 6 APWA-aligned utility classes.
            </p>

            <div className="mt-4 space-y-3.5">
              {SAMPLE_CATEGORY_BREAKDOWN.map((item) => {
                const meta = UTILITY_CATEGORIES[item.category];
                const pct = Math.round((item.sampleCount / maxCategoryCount) * 100);
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.colorHex }}
                        />
                        <span className="font-medium text-slate-200">{meta.name}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {item.sampleCount} sample · {item.typicalDepthRange}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-navy-950">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: meta.colorHex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Colab → FastAPI Integration</h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start justify-between gap-2 rounded-lg bg-navy-950/70 px-3 py-2">
                <span>1. React Engineering UI</span>
                <span className="font-mono text-emerald-400">READY</span>
              </li>
              <li className="flex items-start justify-between gap-2 rounded-lg bg-navy-950/70 px-3 py-2">
                <span>2. Colab YOLO Weights ({settings.modelWeightsPath})</span>
                <span className="font-mono text-amber-300">
                  {health.modelLoaded ? 'LOADED' : 'PENDING'}
                </span>
              </li>
              <li className="flex items-start justify-between gap-2 rounded-lg bg-navy-950/70 px-3 py-2">
                <span>3. FastAPI Endpoint (`POST /api/v1/predict`)</span>
                <span
                  className={`font-mono ${
                    health.state === 'connected' ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {health.state === 'connected' ? 'ONLINE' : 'OFFLINE'}
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('ai-detection')}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
            >
              Inspect AI Detection Schema
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Scan History Table */}
      <div className="panel-surface overflow-hidden rounded-xl">
        <div className="flex flex-col gap-3 border-b border-cyan-500/15 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-white">Recent Scan History</h2>
            <DataSourceBadge source="sample" />
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="Filter sample scans..."
              className="w-full rounded-lg border border-slate-700/80 bg-navy-950 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/70 font-mono text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Scan ID</th>
                <th className="px-5 py-3">Corridor / Site</th>
                <th className="px-5 py-3">Antenna</th>
                <th className="px-5 py-3">Length / Depth</th>
                <th className="px-5 py-3">Reference Classes</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredHistory.map((row, idx) => (
                <tr key={row.id} className="hover:bg-navy-800/40">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono font-semibold text-cyan-300">
                    {row.scanCode}
                  </td>
                  <td className="px-5 py-3.5 text-slate-200">{row.corridorName}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-slate-300">
                    {row.antennaMhz} MHz
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-slate-300">
                    {row.lengthM.toFixed(1)} m / {row.maxDepthM.toFixed(1)} m
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {row.primaryCategories.map((cat) => {
                        const m = UTILITY_CATEGORIES[cat];
                        return (
                          <span
                            key={cat}
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${m.badgeClass}`}
                          >
                            {m.shortName}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                      {row.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onLoadSamplePreset(
                          SAMPLE_PRESET_SCANS[idx % SAMPLE_PRESET_SCANS.length].id,
                          'scanner'
                        )
                      }
                      className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20"
                    >
                      Inspect in Scanner
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
