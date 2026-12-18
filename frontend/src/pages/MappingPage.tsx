import React, { useMemo, useState } from 'react';
import { Compass, Database, Layers, MapPin, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import { SAMPLE_MAPPED_UTILITIES, SAMPLE_TRANSECTS } from '../data/sampleData';
import type {
  DatasetScanMetadata,
  MappedUtilitySegment,
  PlatformSettings,
  UtilityCategory,
} from '../types/gpr';
import { formatDepth, UTILITY_CATEGORIES, UTILITY_CATEGORY_LIST } from '../utils/physics';

interface MappingPageProps {
  settings: PlatformSettings;
  datasetScans: DatasetScanMetadata[];
  selectedScanId: string | null;
  onSelectDatasetScan: (scanId: string) => void;
}

export const MappingPage: React.FC<MappingPageProps> = ({
  settings,
  datasetScans,
  selectedScanId,
  onSelectDatasetScan,
}) => {
  const [visibleCategories, setVisibleCategories] = useState<Record<UtilityCategory, boolean>>({
    power_cable: true,
    water_pipe: true,
    gas_line: true,
    telecom_fiber: true,
    sewer_drain: true,
    rebar_void: true,
  });
  const [showTransects, setShowTransects] = useState(true);
  const [showDepthLabels, setShowDepthLabels] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<MappedUtilitySegment | null>(
    SAMPLE_MAPPED_UTILITIES[0]
  );

  const visibleSegments = useMemo(
    () => SAMPLE_MAPPED_UTILITIES.filter((seg) => visibleCategories[seg.category]),
    [visibleCategories]
  );

  const toggleCategory = (cat: UtilityCategory) => {
    setVisibleCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="space-y-6">
      {/* 1. Real Restored Dataset Pipe Geometry Cross-Section */}
      <div className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-cyan-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Restored `gpr_dataset` Pipe Burial Geometry (`metadata.csv`)
              </h2>
              <p className="text-xs text-slate-400">
                Actual gprMax cylinder depths (0.02 m – 0.11 m center depth, radius 0.01 m) across
                the 10 simulated scans. No positions or measurements invented.
              </p>
            </div>
          </div>
          <DataSourceBadge source={datasetScans.length > 0 ? 'dataset' : 'awaiting'} />
        </div>

        {datasetScans.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-navy-950 p-4">
            <svg viewBox="0 0 920 210" className="h-48 w-full min-w-[640px]">
              {/* Surface line at depth 0 */}
              <line x1="50" y1="30" x2="890" y2="30" stroke="#22d3ee" strokeWidth="2" />
              <text x="52" y="20" fill="#67e8f9" fontSize="11" fontFamily="monospace">
                Ground Surface (0.00 m) — Half-space εᵣ = 6.0 (gprMax simulation domain)
              </text>

              {/* Depth grid lines */}
              {[0.03, 0.06, 0.09, 0.12].map((d) => {
                const y = 30 + (d / 0.13) * 155;
                return (
                  <g key={d}>
                    <line
                      x1="50"
                      y1={y}
                      x2="890"
                      y2={y}
                      stroke="rgba(148,163,184,0.18)"
                      strokeDasharray="4 4"
                    />
                    <text x="6" y={y + 4} fill="#94a3b8" fontSize="10" fontFamily="monospace">
                      {d.toFixed(2)}m
                    </text>
                  </g>
                );
              })}

              {/* 10 Real Pipe Cross-Sections */}
              {datasetScans.map((scan, idx) => {
                const cx = 95 + idx * 84;
                const cy = 30 + (scan.depth_center_m / 0.13) * 155;
                const isSelected = selectedScanId === scan.scan_id;
                return (
                  <g
                    key={scan.scan_id}
                    className="cursor-pointer"
                    onClick={() => onSelectDatasetScan(scan.scan_id)}
                  >
                    <line
                      x1={cx}
                      y1={30}
                      x2={cx}
                      y2={cy}
                      stroke={isSelected ? '#22d3ee' : 'rgba(59,130,246,0.35)'}
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 11 : 9}
                      fill={isSelected ? '#06b6d4' : '#3b82f6'}
                      fillOpacity={0.3}
                      stroke={isSelected ? '#67e8f9' : '#60a5fa'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      x={cx}
                      y={cy + 23}
                      textAnchor="middle"
                      fill={isSelected ? '#67e8f9' : '#cbd5e1'}
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      #{idx + 1} ({scan.depth_center_m.toFixed(2)}m)
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-400">
            Connect FastAPI to plot the 10 verified pipe depths from `metadata.csv`.
          </p>
        )}
      </div>

      {/* 2. Illustrative City Corridor GIS Plan View (Clearly Marked Sample) */}
      <SampleNoticeBanner
        title="Illustrative Indian City Utility Corridor Plan View — Sample GIS Layout Only"
        description="The street corridor map below is a clearly labeled sample GIS layout demonstrating multi-utility strike-prevention visualization. The restored gpr_dataset contains controlled half-space simulations and does not include GPS coordinates."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <div className="panel-surface overflow-hidden rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/15 bg-navy-900/80 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-cyan-400" />
                <span className="text-xs font-semibold text-white">
                  Corridor GIS Layout (Sample Reference)
                </span>
                <DataSourceBadge source="sample" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransects((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    showTransects
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-navy-950 text-slate-400'
                  }`}
                >
                  Transects
                </button>
                <button
                  type="button"
                  onClick={() => setShowDepthLabels((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    showDepthLabels
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-navy-950 text-slate-400'
                  }`}
                >
                  Depth Tags
                </button>
                <div className="flex items-center rounded-lg border border-slate-700 bg-navy-950">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(2))))}
                    className="p-1.5 text-slate-300 hover:text-cyan-300"
                    title="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-1.5 font-mono text-[11px] text-slate-300">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
                    className="p-1.5 text-slate-300 hover:text-cyan-300"
                    title="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                    className="border-l border-slate-700 p-1.5 text-slate-400 hover:text-cyan-300"
                    title="Reset view"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div
              className="relative h-[400px] cursor-grab overflow-hidden bg-navy-950 bg-grid-engineering active:cursor-grabbing"
              onMouseDown={(e) => setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y })}
              onMouseMove={(e) => {
                if (!dragOrigin) return;
                setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y });
              }}
              onMouseUp={() => setDragOrigin(null)}
              onMouseLeave={() => setDragOrigin(null)}
            >
              <svg
                viewBox="0 0 1000 560"
                className="h-full w-full select-none transition-transform duration-75"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
              >
                <rect
                  x="40"
                  y="90"
                  width="920"
                  height="340"
                  rx="8"
                  fill="rgba(15, 29, 56, 0.45)"
                  stroke="rgba(56, 189, 248, 0.18)"
                  strokeWidth="1.5"
                />
                <line
                  x1="40"
                  y1="260"
                  x2="960"
                  y2="260"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="2"
                  strokeDasharray="14 10"
                />
                <rect
                  x="270"
                  y="20"
                  width="115"
                  height="520"
                  fill="rgba(15, 29, 56, 0.35)"
                  stroke="rgba(56, 189, 248, 0.12)"
                  strokeWidth="1"
                />

                <text
                  x="500"
                  y="52"
                  textAnchor="middle"
                  fill="rgba(251, 191, 36, 0.65)"
                  fontSize="12"
                  fontFamily="monospace"
                >
                  SAMPLE SUBSURFACE GIS CORRIDOR — ILLUSTRATIVE REFERENCE ONLY
                </text>

                {showTransects &&
                  SAMPLE_TRANSECTS.map((tr) => (
                    <g key={tr.id}>
                      <line
                        x1={tr.start.x}
                        y1={tr.start.y}
                        x2={tr.end.x}
                        y2={tr.end.y}
                        stroke="#22d3ee"
                        strokeOpacity="0.45"
                        strokeWidth="2"
                        strokeDasharray="5 5"
                      />
                      <circle cx={tr.start.x} cy={tr.start.y} r="4" fill="#22d3ee" />
                      <circle cx={tr.end.x} cy={tr.end.y} r="4" fill="#22d3ee" />
                      <text
                        x={tr.start.x + 8}
                        y={tr.start.y + 12}
                        fill="#67e8f9"
                        fontSize="11"
                        fontFamily="monospace"
                      >
                        {tr.name}
                      </text>
                    </g>
                  ))}

                {visibleSegments.map((seg) => {
                  const meta = UTILITY_CATEGORIES[seg.category];
                  const pointsStr = seg.points.map((p) => `${p.x},${p.y}`).join(' ');
                  const isSelected = selectedSegment?.id === seg.id;
                  const midPoint = seg.points[Math.floor(seg.points.length / 2)];

                  return (
                    <g
                      key={seg.id}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSegment(seg);
                      }}
                    >
                      {isSelected && (
                        <polyline
                          points={pointsStr}
                          fill="none"
                          stroke={meta.colorHex}
                          strokeOpacity="0.35"
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      <polyline
                        points={pointsStr}
                        fill="none"
                        stroke={meta.colorHex}
                        strokeWidth={isSelected ? '5' : '3.5'}
                        strokeDasharray="10 5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {seg.points.map((pt, i) => (
                        <circle
                          key={`${seg.id}-pt-${i}`}
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? 5.5 : 4}
                          fill="#040914"
                          stroke={meta.colorHex}
                          strokeWidth="2.5"
                        />
                      ))}

                      {showDepthLabels && midPoint && (
                        <g transform={`translate(${midPoint.x + 10}, ${midPoint.y - 12})`}>
                          <rect
                            x="0"
                            y="-12"
                            width="136"
                            height="20"
                            rx="4"
                            fill="rgba(4, 9, 20, 0.88)"
                            stroke={meta.colorHex}
                            strokeWidth="1"
                          />
                          <text
                            x="7"
                            y="2"
                            fill="#f8fafc"
                            fontSize="10.5"
                            fontFamily="monospace"
                          >
                            {meta.shortName} · {formatDepth(seg.depthM, settings.depthUnit)} [S]
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Layer Controls & Details */}
        <div className="space-y-5 xl:col-span-4">
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Sample Corridor Layers</h2>
            </div>
            <div className="mt-4 space-y-2">
              {UTILITY_CATEGORY_LIST.map((cat) => {
                const count = SAMPLE_MAPPED_UTILITIES.filter((s) => s.category === cat.id).length;
                const enabled = visibleCategories[cat.id];
                return (
                  <label
                    key={cat.id}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-navy-950/70 px-3 py-2 text-xs hover:border-slate-700"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => toggleCategory(cat.id)}
                        className="h-3.5 w-3.5 accent-cyan-400"
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.colorHex }}
                      />
                      <span className="text-slate-200">{cat.name}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">{count}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">Selected Utility (Sample)</h2>
              </div>
              <DataSourceBadge source="sample" />
            </div>

            {selectedSegment && (
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-lg border border-slate-800 bg-navy-950/80 p-3">
                  <div className="font-semibold text-white">{selectedSegment.label}</div>
                  <div className="mt-1 font-mono text-[11px] text-cyan-300">
                    {UTILITY_CATEGORIES[selectedSegment.category].apwaCode} ·{' '}
                    {selectedSegment.corridorSide}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 font-mono">
                  <div className="rounded-lg bg-navy-950/70 p-2.5">
                    <div className="text-[10px] text-slate-500">SAMPLE DEPTH</div>
                    <div className="mt-0.5 text-sm font-semibold text-cyan-300">
                      {formatDepth(selectedSegment.depthM, settings.depthUnit)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-navy-950/70 p-2.5">
                    <div className="text-[10px] text-slate-500">SPEC</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-200">
                      {selectedSegment.diameterMm} mm
                    </div>
                  </div>
                </div>

                <p className="rounded-lg bg-navy-950/60 p-3 leading-relaxed text-slate-400">
                  {selectedSegment.notes}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
