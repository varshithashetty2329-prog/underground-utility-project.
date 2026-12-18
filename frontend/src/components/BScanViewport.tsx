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
  const [contrast, setContrast] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [showGrid, setShowGrid] = useState(false);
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
      twtt: (frac * timeWindowNs).toFixed(2),
      depthLabel: formatDepth(frac * maxDepthM, depthUnit),
    }));
  }, [timeWindowNs, maxDepthM, depthUnit]);

  const lateralTicks = useMemo(() => {
    const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1];
    return ticks.map((frac) => ({
      frac,
      label: `${(frac * scanLengthM).toFixed(2)}m`,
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
    const xM = (cursorNorm.x * scanLengthM).toFixed(3);
    const twtt = (cursorNorm.y * timeWindowNs).toFixed(2);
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-teal-500" />
          <span className="truncate font-mono text-xs font-semibold text-navy-900">
            {imageName}
          </span>
          <span className="hidden rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 sm:inline-block">
            εᵣ={dielectricConstant.toFixed(1)} · {timeWindowNs.toFixed(2)}ns · {scanLengthM}m
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-teal-600" />
            <span className="text-[11px] font-medium text-slate-600">Contrast</span>
            <input
              type="range"
              min={70}
              max={180}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              aria-label="Radargram contrast gain"
              className="h-1 w-16 cursor-pointer accent-teal-600"
            />
            <input
              type="range"
              min={75}
              max={140}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              aria-label="Radargram brightness"
              className="hidden h-1 w-14 cursor-pointer accent-blue-600 sm:block"
            />
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:text-navy-900"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[11px] text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:text-navy-900"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="border-l border-slate-200 p-1.5 text-slate-500 hover:text-navy-900"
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
                ? 'border-teal-300 bg-teal-50 text-teal-700'
                : 'border-slate-200 bg-white text-slate-600 hover:text-navy-900'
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
                  ? 'border-blue-300 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-navy-900'
              }`}
            >
              {showBoxes ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Regions ({detections.length})
            </button>
          )}
        </div>
      </div>

      {/* Viewer stage */}
      <div className="relative overflow-auto bg-slate-100/70 p-4">
        <div
          className="mx-auto origin-top-left transition-transform duration-150"
          style={{ width: `${zoom * 100}%`, minWidth: '480px' }}
        >
          {/* Top lateral axis */}
          <div className="mb-1.5 ml-16 flex justify-between font-mono text-[10px] text-slate-500">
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
                  <div className="font-semibold text-teal-700">{t.depthLabel}</div>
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
              className="relative flex-1 cursor-crosshair overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm"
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

              {showGrid && (
                <div className="pointer-events-none absolute inset-0">
                  {[0.2, 0.4, 0.6, 0.8].map((x) => (
                    <div
                      key={`vx-${x}`}
                      className="absolute bottom-0 top-0 border-l border-dashed border-teal-500/40"
                      style={{ left: `${x * 100}%` }}
                    />
                  ))}
                  {[0.25, 0.5, 0.75].map((y) => (
                    <div
                      key={`hy-${y}`}
                      className="absolute left-0 right-0 border-t border-dashed border-teal-500/40"
                      style={{ top: `${y * 100}%` }}
                    />
                  ))}
                </div>
              )}

              {showBoxes &&
                detections.map((det) => {
                  const meta = UTILITY_CATEGORIES[det.category];
                  const left = `${det.bbox.x1 * 100}%`;
                  const top = `${det.bbox.y1 * 100}%`;
                  const width = `${(det.bbox.x2 - det.bbox.x1) * 100}%`;
                  const height = `${(det.bbox.y2 - det.bbox.y1) * 100}%`;
                  const isSelected = selectedDetectionId === det.id;
                  const isBaseline = det.source === 'baseline_signal_processing';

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
                        border: `2px ${isBaseline ? 'dashed' : 'solid'} ${meta.colorHex}`,
                        backgroundColor: isSelected
                          ? `${meta.colorHex}26`
                          : `${meta.colorHex}10`,
                        boxShadow: isSelected ? `0 0 0 2px rgba(15,23,42,0.45)` : undefined,
                      }}
                    >
                      <span
                        className="absolute -top-6 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white shadow-sm"
                        style={{ backgroundColor: meta.colorHex }}
                      >
                        {isBaseline ? 'Baseline Region' : meta.shortName}
                        {det.confidence !== null
                          ? ` ${(det.confidence * 100).toFixed(0)}%`
                          : ''}
                      </span>
                    </button>
                  );
                })}

              {cursorNorm && (
                <div className="pointer-events-none absolute inset-0">
                  <div
                    className="absolute bottom-0 top-0 border-l border-teal-500/60"
                    style={{ left: `${cursorNorm.x * 100}%` }}
                  />
                  <div
                    className="absolute left-0 right-0 border-t border-teal-500/60"
                    style={{ top: `${cursorNorm.y * 100}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 font-mono text-[11px] text-slate-600">
        <div className="flex items-center gap-2">
          <Crosshair className="h-3.5 w-3.5 text-teal-600" />
          {cursorReadout ? (
            <span className="text-navy-900">
              Pos: <span className="font-semibold text-teal-700">{cursorReadout.xM} m</span> · TWTT:{' '}
              <span className="font-semibold text-teal-700">{cursorReadout.twtt} ns</span> · Est.
              Depth: <span className="font-semibold text-teal-700">{cursorReadout.depth}</span>
            </span>
          ) : (
            <span>Move cursor over the B-scan image to read position and travel-time values</span>
          )}
        </div>
        <div>
          Time Window Depth:{' '}
          <span className="font-semibold text-navy-900">{formatDepth(maxDepthM, depthUnit)}</span>
        </div>
      </div>
    </div>
  );
};
