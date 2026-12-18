import React from 'react';
import { Database, Info, MapPin, Radar } from 'lucide-react';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import type {
  DatasetScanMetadata,
  InferenceResult,
  NavTab,
  PlatformSettings,
  UploadedScan,
} from '../types/gpr';
import { formatDepth, UTILITY_CATEGORIES } from '../utils/physics';

interface MappingPageProps {
  settings: PlatformSettings;
  datasetScans: DatasetScanMetadata[];
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  onSelectDatasetScan: (scanId: string, goToTab?: NavTab) => void;
  onNavigate: (tab: NavTab) => void;
}

export const MappingPage: React.FC<MappingPageProps> = ({
  settings,
  datasetScans,
  activeScan,
  latestInference,
  onSelectDatasetScan,
  onNavigate,
}) => {
  const activeDetections =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference.detections
      : [];

  return (
    <div className="space-y-6">
      <SampleNoticeBanner
        variant="info"
        title="Verified Subsurface Geometry & Available Detection Results"
        description="This view displays only genuine simulation pipe configurations from gpr_dataset/metadata.csv and actual detection outputs from your processed scan. Geographic GPS coordinates are not included in gpr_dataset and are not invented."
      />

      {/* 1. Real gprMax Simulation Depth Geometry */}
      <div className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-teal-600" />
            <div>
              <h2 className="text-sm font-semibold text-navy-900">
                Simulated Pipe Burial Depth Cross-Section (`metadata.csv`)
              </h2>
              <p className="text-xs text-slate-500">
                Controlled gprMax half-space domain (0.24 m × 0.21 m, pipe radius 0.01 m, center x
                = 0.120 m). Click any pipe to open its scan.
              </p>
            </div>
          </div>
          <DataSourceBadge source={datasetScans.length > 0 ? 'dataset' : 'awaiting'} />
        </div>

        {datasetScans.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
            <svg viewBox="0 0 920 220" className="h-52 w-full min-w-[640px]">
              {/* Ground surface */}
              <line x1="55" y1="34" x2="895" y2="34" stroke="#0d9488" strokeWidth="2.5" />
              <text x="58" y="22" fill="#0f172a" fontSize="11" fontFamily="Inter, sans-serif">
                Ground Surface (0.00 m) — Dielectric Half-Space (εᵣ = 6.0)
              </text>

              {/* Depth grid */}
              {[0.03, 0.06, 0.09, 0.12].map((d) => {
                const y = 34 + (d / 0.13) * 160;
                return (
                  <g key={d}>
                    <line
                      x1="55"
                      y1={y}
                      x2="895"
                      y2={y}
                      stroke="#cbd5e1"
                      strokeDasharray="4 4"
                    />
                    <text x="8" y={y + 4} fill="#64748b" fontSize="10" fontFamily="monospace">
                      {d.toFixed(2)}m
                    </text>
                  </g>
                );
              })}

              {/* 10 Real Pipe Cross-Sections */}
              {datasetScans.map((scan, idx) => {
                const cx = 100 + idx * 84;
                const cy = 34 + (scan.depth_center_m / 0.13) * 160;
                const isSelected = activeScan?.datasetScanId === scan.scan_id;
                return (
                  <g
                    key={scan.scan_id}
                    className="cursor-pointer"
                    onClick={() => onSelectDatasetScan(scan.scan_id, 'scan')}
                  >
                    <line
                      x1={cx}
                      y1={34}
                      x2={cx}
                      y2={cy}
                      stroke={isSelected ? '#0d9488' : '#94a3b8'}
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 11 : 9}
                      fill={isSelected ? '#0d9488' : '#2563eb'}
                      fillOpacity={0.2}
                      stroke={isSelected ? '#0f766e' : '#2563eb'}
                      strokeWidth={isSelected ? 2.5 : 1.75}
                    />
                    <text
                      x={cx}
                      y={cy + 23}
                      textAnchor="middle"
                      fill={isSelected ? '#0f766e' : '#334155'}
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      #{idx + 1} ({scan.depth_center_m.toFixed(2)}m)
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
            Connect the FastAPI backend to display verified pipe depths from{' '}
            <code className="font-mono">metadata.csv</code>.
          </div>
        )}
      </div>

      {/* 2. Genuinely Available Detection Results for Active Scan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel-surface overflow-hidden rounded-xl lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-semibold text-navy-900">
                Active Scan Detection Output
              </h2>
            </div>
            <DataSourceBadge
              source={
                latestInference?.source === 'fastapi_yolo'
                  ? 'fastapi_yolo'
                  : activeDetections.length > 0
                  ? 'baseline'
                  : 'awaiting'
              }
            />
          </div>

          {activeDetections.length === 0 ? (
            <div className="p-8 text-center">
              <Radar className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-navy-900">
                No Processed Detection Results Loaded
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Select and process a scan in the GPR Scanner to view its detected subsurface
                reflection regions here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('scan')}
                className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Open GPR Scanner
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Scan</th>
                    <th className="px-5 py-3">Detection</th>
                    <th className="px-5 py-3">Lateral Pos</th>
                    <th className="px-5 py-3">TWTT</th>
                    <th className="px-5 py-3">Est. Depth</th>
                    <th className="px-5 py-3">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeDetections.map((det) => (
                    <tr key={det.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono font-semibold text-navy-900">
                        {activeScan?.name}
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        {det.source === 'baseline_signal_processing'
                          ? det.label
                          : UTILITY_CATEGORIES[det.category].name}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-700">
                        {det.lateralPositionM} m
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-700">
                        {det.twoWayTravelTimeNs} ns
                      </td>
                      <td className="px-5 py-3 font-mono font-semibold text-teal-700">
                        {formatDepth(det.estimatedDepthM, settings.depthUnit)}
                      </td>
                      <td className="px-5 py-3 font-mono text-[11px] text-slate-600">
                        {det.confidence !== null
                          ? `YOLO (${(det.confidence * 100).toFixed(1)}%)`
                          : `Baseline (${det.signalEnergyZscore ?? '—'}σ)`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel-surface rounded-xl p-5 lg:col-span-4">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-teal-600" />
            <h3 className="text-sm font-semibold text-navy-900">Geographic Mapping Note</h3>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
            The current <code className="font-mono">gpr_dataset</code> consists of controlled gprMax
            numerical simulations without GPS/GIS survey coordinates. To avoid fabricating field
            locations, city-scale street mapping will populate only when geotagged survey transects
            or field coordinates are supplied.
          </p>
        </div>
      </div>
    </div>
  );
};
