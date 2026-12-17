import React, { useMemo, useState } from 'react';
import {
  Compass,
  Layers,
  MapPin,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import { SAMPLE_MAPPED_UTILITIES, SAMPLE_TRANSECTS } from '../data/sampleData';
import type {
  InferenceResult,
  MappedUtilitySegment,
  PlatformSettings,
  UploadedScan,
  UtilityCategory,
} from '../types/gpr';
import { formatDepth, UTILITY_CATEGORIES, UTILITY_CATEGORY_LIST } from '../utils/physics';

interface MappingPageProps {
  settings: PlatformSettings;
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
}

export const MappingPage: React.FC<MappingPageProps> = ({
  settings,
  activeScan,
  latestInference,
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

  // Convert live FastAPI YOLO detections into mapped markers/segments if available
  const liveMappedSegments = useMemo<MappedUtilitySegment[]>(() => {
    if (
      !latestInference ||
      latestInference.status !== 'completed' ||
      latestInference.source !== 'fastapi_yolo'
    ) {
      return [];
    }
    return latestInference.detections.map((det, idx) => {
      const yPos = 90 + ((idx + 1) / (latestInference.detections.length + 1)) * 360;
      const xPos = 140 + (det.lateralPositionM / Math.max(1, activeScan?.scanLengthM ?? 12)) * 720;
      return {
        id: `live-map-${det.id}`,
        label: `Live YOLO: ${det.label}`,
        category: det.category,
        depthM: det.estimatedDepthM,
        diameterMm: 150,
        material: 'Inferred from B-Scan',
        corridorSide: `Scan ${activeScan?.name ?? 'Uploaded'} @ ${det.lateralPositionM}m`,
        points: [
          { x: Math.max(60, xPos - 140), y: yPos },
          { x: Math.min(940, xPos + 140), y: yPos },
        ],
        source: 'fastapi_yolo',
        confidence: det.confidence,
        notes: `Live prediction from FastAPI YOLO at TWTT ${det.twoWayTravelTimeNs} ns.`,
      };
    });
  }, [latestInference, activeScan]);

  const allSegments = useMemo(
    () => [...liveMappedSegments, ...SAMPLE_MAPPED_UTILITIES],
    [liveMappedSegments]
  );

  const visibleSegments = useMemo(
    () => allSegments.filter((seg) => visibleCategories[seg.category]),
    [allSegments, visibleCategories]
  );

  const toggleCategory = (cat: UtilityCategory) => {
    setVisibleCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="space-y-6">
      <SampleNoticeBanner
        title="Sample Underground Corridor Map — Clearly Identified Demonstration Data"
        description={
          liveMappedSegments.length > 0
            ? 'Live YOLO detections from your uploaded scan are plotted alongside the sample corridor basemap. Sample corridors are explicitly badged SAMPLE DATA.'
            : 'The utility corridors, transects, and depths shown below are synthetic sample survey data to demonstrate the GIS interface. Connect FastAPI + YOLO to map real field scans.'
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive Map Canvas */}
        <div className="space-y-4 xl:col-span-8">
          <div className="panel-surface overflow-hidden rounded-xl">
            {/* Map Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/15 bg-navy-900/80 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-cyan-400" />
                <span className="text-xs font-semibold text-white">
                  Corridor Plan View (Sample Sector 4 Grid)
                </span>
                <DataSourceBadge
                  source={liveMappedSegments.length > 0 ? 'fastapi_yolo' : 'sample'}
                />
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

            {/* Interactive SVG Map */}
            <div
              className="relative h-[430px] cursor-grab overflow-hidden bg-navy-950 bg-grid-engineering active:cursor-grabbing"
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
                {/* Roadway / Corridor Basemap */}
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
                {/* Road centerline */}
                <line
                  x1="40"
                  y1="260"
                  x2="960"
                  y2="260"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="2"
                  strokeDasharray="14 10"
                />
                {/* Cross street */}
                <rect
                  x="270"
                  y="20"
                  width="115"
                  height="520"
                  fill="rgba(15, 29, 56, 0.35)"
                  stroke="rgba(56, 189, 248, 0.12)"
                  strokeWidth="1"
                />

                {/* Sample Watermark inside map */}
                <text
                  x="500"
                  y="52"
                  textAnchor="middle"
                  fill="rgba(251, 191, 36, 0.55)"
                  fontSize="12"
                  fontFamily="monospace"
                >
                  SAMPLE SUBSURFACE GIS CORRIDOR — DEMONSTRATION DATA ONLY
                </text>

                {/* Survey Transects */}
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

                {/* Utility Segments */}
                {visibleSegments.map((seg) => {
                  const meta = UTILITY_CATEGORIES[seg.category];
                  const pointsStr = seg.points.map((p) => `${p.x},${p.y}`).join(' ');
                  const isSelected = selectedSegment?.id === seg.id;
                  const midPoint = seg.points[Math.floor(seg.points.length / 2)];
                  const isSample = seg.source === 'sample';

                  return (
                    <g
                      key={seg.id}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSegment(seg);
                      }}
                    >
                      {/* Glow under selected line */}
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
                        strokeDasharray={isSample ? '10 5' : undefined}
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
                            {meta.shortName} · {formatDepth(seg.depthM, settings.depthUnit)}
                            {isSample ? ' [S]' : ''}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Map Legend Overlay */}
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-slate-700/80 bg-navy-950/90 px-3 py-2 font-mono text-[10px] text-slate-300">
                Drag to pan · Click any utility line to inspect depth & material · [S] = Sample
              </div>
            </div>
          </div>

          {/* Subsurface Depth Cross-Section Profile */}
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Subsurface Burial Depth Profile
              </h3>
              <DataSourceBadge
                source={liveMappedSegments.length > 0 ? 'fastapi_yolo' : 'sample'}
              />
            </div>
            <div className="mt-4 space-y-2.5">
              {visibleSegments.map((seg) => {
                const meta = UTILITY_CATEGORIES[seg.category];
                const pct = Math.min(100, Math.round((seg.depthM / 3.0) * 100));
                return (
                  <button
                    key={`prof-${seg.id}`}
                    type="button"
                    onClick={() => setSelectedSegment(seg)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-navy-800/50"
                  >
                    <span className="w-24 shrink-0 font-mono text-xs text-slate-300">
                      {meta.shortName}
                    </span>
                    <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-navy-950">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: meta.colorHex }}
                      />
                    </div>
                    <span className="w-20 shrink-0 text-right font-mono text-xs text-cyan-300">
                      {formatDepth(seg.depthM, settings.depthUnit)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Layer Toggles + Selected Utility Inspector */}
        <div className="space-y-5 xl:col-span-4">
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Utility Layer Controls</h2>
            </div>
            <div className="mt-4 space-y-2">
              {UTILITY_CATEGORY_LIST.map((cat) => {
                const count = allSegments.filter((s) => s.category === cat.id).length;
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
                <h2 className="text-sm font-semibold text-white">Selected Utility Details</h2>
              </div>
              {selectedSegment && (
                <DataSourceBadge
                  source={selectedSegment.source === 'fastapi_yolo' ? 'fastapi_yolo' : 'sample'}
                />
              )}
            </div>

            {selectedSegment ? (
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
                    <div className="text-[10px] text-slate-500">ESTIMATED DEPTH</div>
                    <div className="mt-0.5 text-sm font-semibold text-cyan-300">
                      {formatDepth(selectedSegment.depthM, settings.depthUnit)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-navy-950/70 p-2.5">
                    <div className="text-[10px] text-slate-500">DIAMETER / SPEC</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-200">
                      {selectedSegment.diameterMm} mm
                    </div>
                  </div>
                  <div className="rounded-lg bg-navy-950/70 p-2.5">
                    <div className="text-[10px] text-slate-500">MATERIAL</div>
                    <div className="mt-0.5 text-slate-200">{selectedSegment.material}</div>
                  </div>
                  <div className="rounded-lg bg-navy-950/70 p-2.5">
                    <div className="text-[10px] text-slate-500">CONFIDENCE</div>
                    <div className="mt-0.5 text-slate-200">
                      {selectedSegment.confidence !== null
                        ? `${(selectedSegment.confidence * 100).toFixed(1)}%`
                        : 'N/A (Sample)'}
                    </div>
                  </div>
                </div>

                <p className="rounded-lg bg-navy-950/60 p-3 leading-relaxed text-slate-400">
                  {selectedSegment.notes}
                </p>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-400">
                Click any utility corridor on the interactive map to view depth, location, and
                material details.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
