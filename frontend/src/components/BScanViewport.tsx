import React, { useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  Grid,
  Maximize2,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { UtilityDetection } from '../types/gpr';
import { computeDepthMeters, formatDepth, UTILITY_CATEGORIES } from '../utils/physics';

interface BScanViewportProps {
  imageUrl: string;
  imageName: string;
  dielectricConstant: number;
  timeWindowNs: number;
  scanLengthM: number;
  depthUnit: 'm' | 'ft';
  detections?: UtilityDetection[];
  selectedDetectionId?: string | null;
  onSelectDetection?: (detection: UtilityDetection | null) => void;
  showBoxesDefault?: boolean;
}

export const BScanViewport: React.FC<BScanViewportProps> = ({
  imageUrl,
  imageName,
  dielectricConstant,
  timeWindowNs,
  scanLengthM,
  depthUnit,
  detections = [],
  selectedDetectionId = null,
  onSelectDetection,
  showBoxesDefault = true,
}) => {
  const [zoom, setZoom] = useState(1);
  const [contrast, setContrast] = useState(110);
  const [brightness, setBrightness] = useState(100);
  const [showGrid, setShowGrid] = useState(true);
  const [showBoxes, setShowBoxes] = useState(showBoxesDefault);
  const [cursorNorm, setCursorNorm] = useState<{ x: number; y: number } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);

  const maxDepthM = useMemo(
    () => computeDepthMeters(timeWindowNs, dielectricConstant),
    [timeWindowNs, dielectricConstant]
  );

  const depthTicks = useMemo(() => {
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    return ticks.map((frac) => ({
      frac,
      twtt: (frac * timeWindowNs).toFixed(1),
      depthLabel: formatDepth(frac * maxDepthM, depthUnit),
    }));
  }, [timeWindowNs, maxDepthM, depthUnit]);

  const lateralTicks = useMemo(() => {
    const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1];
    return ticks.map((frac) => ({
      frac,
      label: `${(frac * scanLengthM).toFixed(1)}m`,
    }));
  }, [scanLengthM]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setCursorNorm({ x, y });
  };

  const cursorReadout = useMemo(() => {
    if (!cursorNorm) return null;
    const xM = (cursorNorm.x * scanLengthM).toFixed(2);
    const twtt = (cursorNorm.y * timeWindowNs).toFixed(1);
    const depthM = computeDepthMeters(cursorNorm.y * timeWindowNs, dielectricConstant);
    return {
      xM,
      twtt,
      depth: formatDepth(depthM, depthUnit),
    };
  }, [cursorNorm, scanLengthM, timeWindowNs, dielectricConstant, depthUnit]);

  return (
    <div className="panel-surface overflow-hidden rounded-xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/15 bg-navy-900/80 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          <span className="truncate font-mono text-xs font-medium text-slate-200">{imageName}</span>
          <span className="hidden rounded bg-navy-800 px-2 py-0.5 font-mono text-[11px] text-cyan-300 sm:inline-block">
            εᵣ={dielectricConstant.toFixed(1)} · {timeWindowNs}ns · {scanLengthM}m
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-navy-950/80 px-2 py-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-400" />
            <span className="font-mono text-[11px] text-slate-400">Gain</span>
            <input
              type="range"
              min={70}
              max={180}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              aria-label="Radargram contrast gain"
              className="h-1 w-16 accent-cyan-400 cursor-pointer"
            />
            <input
              type="range"
              min={75}
              max={140}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              aria-label="Radargram brightness"
              className="hidden h-1 w-14 accent-blue-400 cursor-pointer sm:block"
            />
          </div>

          <div className="flex items-center rounded-lg border border-slate-700/70 bg-navy-950/80">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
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
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
              className="p-1.5 text-slate-300 hover:text-cyan-300"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="border-l border-slate-700/70 p-1.5 text-slate-400 hover:text-cyan-300"
              title="Reset zoom"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              showGrid
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700/70 bg-navy-950/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            Grid
          </button>

          {detections.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBoxes((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                showBoxes
                  ? 'border-blue-500/40 bg-blue-500/15 text-blue-200'
                  : 'border-slate-700/70 bg-navy-950/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {showBoxes ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Boxes ({detections.length})
            </button>
          )}
        </div>
      </div>

      {/* Viewer stage with axis rulers */}
      <div className="relative overflow-auto bg-navy-950 p-4">
        <div
          className="mx-auto transition-transform duration-150 origin-top-left"
          style={{ width: `${zoom * 100}%`, minWidth: '520px' }}
        >
          {/* Top lateral axis */}
          <div className="mb-1.5 ml-16 flex justify-between font-mono text-[10px] text-slate-400">
            {lateralTicks.map((t) => (
              <span key={t.label}>{t.label}</span>
            ))}
          </div>

          <div className="flex">
            {/* Left depth/time ruler */}
            <div className="relative mr-2 w-14 shrink-0 select-none">
              {depthTicks.map((t) => (
                <div
                  key={t.twtt}
                  className="absolute right-0 -translate-y-1/2 text-right font-mono text-[10px] leading-tight"
                  style={{ top: `${t.frac * 100}%` }}
                >
                  <div className="text-cyan-300">{t.depthLabel}</div>
                  <div className="text-slate-500">{t.twtt}ns</div>
                </div>
              ))}
            </div>

            {/* Radargram Image + Overlays */}
            <div
              ref={stageRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setCursorNorm(null)}
              onClick={() => onSelectDetection?.(null)}
              className="relative flex-1 cursor-crosshair overflow-hidden rounded-lg border border-cyan-500/25 bg-navy-900"
            >
              <img
                src={imageUrl}
                alt={imageName}
                className="block h-auto w-full select-none object-contain"
                style={{
                  filter: `contrast(${contrast}%) brightness(${brightness}%)`,
                }}
                draggable={false}
              />

              {/* Engineering Grid Overlay */}
              {showGrid && (
                <div className="pointer-events-none absolute inset-0">
                  {[0.2, 0.4, 0.6, 0.8].map((x) => (
                    <div
                      key={`vx-${x}`}
                      className="absolute bottom-0 top-0 border-l border-dashed border-cyan-400/20"
                      style={{ left: `${x * 100}%` }}
                    />
                  ))}
                  {[0.25, 0.5, 0.75].map((y) => (
                    <div
                      key={`hy-${y}`}
                      className="absolute left-0 right-0 border-t border-dashed border-cyan-400/20"
                      style={{ top: `${y * 100}%` }}
                    />
                  ))}
                </div>
              )}

              {/* Bounding Box & Hyperbola Apex Overlays */}
              {showBoxes &&
                detections.map((det) => {
                  const meta = UTILITY_CATEGORIES[det.category];
                  const left = `${det.bbox.x1 * 100}%`;
                  const top = `${det.bbox.y1 * 100}%`;
                  const width = `${(det.bbox.x2 - det.bbox.x1) * 100}%`;
                  const height = `${(det.bbox.y2 - det.bbox.y1) * 100}%`;
                  const isSelected = selectedDetectionId === det.id;
                  const isSample = det.source === 'sample';

                  return (
                    <button
                      key={det.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDetection?.(det);
                      }}
                      className="group absolute text-left transition-all"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        border: `2px ${isSample ? 'dashed' : 'solid'} ${meta.colorHex}`,
                        backgroundColor: isSelected
                          ? `${meta.colorHex}29`
                          : `${meta.colorHex}12`,
                        boxShadow: isSelected ? `0 0 0 2px rgba(255,255,255,0.45)` : undefined,
                      }}
                    >
                      <span
                        className="absolute -top-6 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white shadow"
                        style={{ backgroundColor: meta.colorHex }}
                      >
                        {meta.shortName}
                        {det.confidence !== null
                          ? ` ${(det.confidence * 100).toFixed(0)}%`
                          : det.source === 'baseline_signal_processing'
                          ? ' · BASELINE'
                          : ' · SAMPLE'}
                      </span>
                      {/* Apex marker dot */}
                      <span
                        className="absolute left-1/2 top-[18%] h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white"
                        style={{ backgroundColor: meta.colorHex }}
                      />
                    </button>
                  );
                })}

              {/* Interactive Crosshair */}
              {cursorNorm && (
                <div className="pointer-events-none absolute inset-0">
                  <div
                    className="absolute bottom-0 top-0 border-l border-cyan-300/45"
                    style={{ left: `${cursorNorm.x * 100}%` }}
                  />
                  <div
                    className="absolute left-0 right-0 border-t border-cyan-300/45"
                    style={{ top: `${cursorNorm.y * 100}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-500/15 bg-navy-900/90 px-4 py-2 font-mono text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <Crosshair className="h-3.5 w-3.5 text-cyan-400" />
          {cursorReadout ? (
            <span className="text-slate-200">
              Pos: <span className="text-cyan-300">{cursorReadout.xM} m</span> · TWTT:{' '}
              <span className="text-cyan-300">{cursorReadout.twtt} ns</span> · Est. Depth:{' '}
              <span className="text-cyan-300">{cursorReadout.depth}</span>
            </span>
          ) : (
            <span>Move cursor across B-scan radargram to inspect depth & travel-time coordinates</span>
          )}
        </div>
        <div>
          Max Penetration Window:{' '}
          <span className="text-slate-200">{formatDepth(maxDepthM, depthUnit)}</span>
        </div>
      </div>
    </div>
  );
};
