import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Save,
  Trash2,
} from 'lucide-react';
import {
  fetchAnnotations,
  getAnnotationPreviewUrl,
  getDatasetScanImageUrl,
  saveScanAnnotation,
} from '../services/api';
import type { ScanAnnotationRecord, YoloAnnotationBox } from '../types/gpr';

interface AnnotationStudioProps {
  backendUrl: string;
  backendConnected: boolean;
}

export const AnnotationStudio: React.FC<AnnotationStudioProps> = ({
  backendUrl,
  backendConnected,
}) => {
  const [records, setRecords] = useState<ScanAnnotationRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>('metal_pipe_001');
  const [boxes, setBoxes] = useState<YoloAnnotationBox[]>([]);
  const [status, setStatus] = useState<'unlabeled' | 'draft' | 'verified' | 'uncertain'>('draft');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [showRenderedPreview, setShowRenderedPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState<number>(Date.now());

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [drawCurrent, setDrawCurrent] = useState<{ x: number; y: number } | null>(null);

  const loadAll = useCallback(async () => {
    if (!backendConnected) return;
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchAnnotations(backendUrl);
      setRecords(list);
      const current = list.find((r) => r.scan_id === selectedId) ?? list[0];
      if (current) {
        setSelectedId(current.scan_id);
        setBoxes(current.boxes);
        setStatus(current.status);
        setNotes(current.notes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load annotations.');
    } finally {
      setIsLoading(false);
    }
  }, [backendUrl, backendConnected, selectedId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSelectScan = (rec: ScanAnnotationRecord) => {
    setSelectedId(rec.scan_id);
    setBoxes(rec.boxes);
    setStatus(rec.status);
    setNotes(rec.notes);
    setSaveMessage(null);
    setShowRenderedPreview(false);
  };

  const getNormPoint = (clientX: number, clientY: number) => {
    if (!stageRef.current) return { x: 0, y: 0 };
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (showRenderedPreview) return;
    const pt = getNormPoint(e.clientX, e.clientY);
    setDrawStart(pt);
    setDrawCurrent(pt);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!drawStart) return;
    setDrawCurrent(getNormPoint(e.clientX, e.clientY));
  };

  const handleMouseUp = () => {
    if (!drawStart || !drawCurrent) {
      setDrawStart(null);
      setDrawCurrent(null);
      return;
    }
    const x1 = Math.min(drawStart.x, drawCurrent.x);
    const y1 = Math.min(drawStart.y, drawCurrent.y);
    const x2 = Math.max(drawStart.x, drawCurrent.x);
    const y2 = Math.max(drawStart.y, drawCurrent.y);
    const w = x2 - x1;
    const h = y2 - y1;

    if (w >= 0.02 && h >= 0.02) {
      setBoxes((prev) => [
        ...prev,
        {
          class_id: 0,
          class_name: 'underground_pipe',
          xc: Number(((x1 + x2) / 2).toFixed(6)),
          yc: Number(((y1 + y2) / 2).toFixed(6)),
          w: Number(w.toFixed(6)),
          h: Number(h.toFixed(6)),
        },
      ]);
      setSaveMessage(null);
    }

    setDrawStart(null);
    setDrawCurrent(null);
  };

  const handleSave = async (overrideStatus?: 'draft' | 'verified' | 'uncertain') => {
    if (!selectedId) return;
    const nextStatus = overrideStatus ?? status;
    setIsSaving(true);
    setError(null);
    setSaveMessage(null);
    try {
      const updated = await saveScanAnnotation(backendUrl, selectedId, nextStatus, notes, boxes);
      setStatus(updated.status);
      setBoxes(updated.boxes);
      setRecords((prev) => prev.map((r) => (r.scan_id === updated.scan_id ? updated : r)));
      setPreviewKey(Date.now());
      setSaveMessage(`Saved ${updated.boxes.length} box(es) as ${updated.status.toUpperCase()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save annotation.');
    } finally {
      setIsSaving(false);
    }
  };

  const statusBadge = (st: ScanAnnotationRecord['status']) => {
    if (st === 'verified') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (st === 'uncertain') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (st === 'draft') return 'bg-teal-50 text-teal-700 border-teal-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const verifiedCount = records.filter((r) => r.status === 'verified').length;
  const uncertainCount = records.filter((r) => r.status === 'uncertain').length;

  if (!backendConnected) {
    return (
      <div className="panel-surface rounded-xl p-8 text-center text-sm text-slate-500">
        Connect the FastAPI backend to review or edit YOLO annotations.
      </div>
    );
  }

  const activeRecord = records.find((r) => r.scan_id === selectedId);

  return (
    <div className="space-y-4">
      <div className="panel-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-semibold text-navy-900">Target Class: underground_pipe (ID 0)</span>
          <span className="font-medium text-emerald-700">
            Verified: {verifiedCount}/{records.length}
          </span>
          <span className="font-medium text-amber-700">Uncertain: {uncertainCount}</span>
        </div>
        <div className="text-slate-500">
          Click and drag directly on the B-scan image to draw a bounding box.
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Scan Queue */}
        <div className="panel-surface rounded-xl p-4 xl:col-span-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Scans ({records.length})
          </div>
          {isLoading ? (
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              Loading annotations...
            </div>
          ) : (
            <div className="mt-3 max-h-[480px] space-y-1.5 overflow-y-auto pr-1">
              {records.map((rec) => (
                <button
                  key={rec.scan_id}
                  type="button"
                  onClick={() => handleSelectScan(rec)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                    selectedId === rec.scan_id
                      ? 'border-teal-300 bg-teal-50/70 text-navy-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="font-mono font-semibold text-navy-900">{rec.scan_id}</div>
                    <div className="text-[11px] text-slate-500">
                      Top {rec.top_depth_m.toFixed(2)}m · {rec.boxes.length} box
                    </div>
                  </div>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${statusBadge(
                      rec.status
                    )}`}
                  >
                    {rec.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Canvas */}
        <div className="space-y-4 xl:col-span-6">
          <div className="panel-surface overflow-hidden rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-navy-900">
                <Pencil className="h-3.5 w-3.5 text-teal-600" />
                {activeRecord?.filename ?? selectedId}
              </div>

              <button
                type="button"
                onClick={() => setShowRenderedPreview((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  showRenderedPreview
                    ? 'border-teal-300 bg-teal-50 text-teal-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {showRenderedPreview ? 'Back to Editor' : 'Preview Rendered PNG'}
              </button>
            </div>

            <div className="bg-slate-100 p-3">
              {showRenderedPreview ? (
                <img
                  src={getAnnotationPreviewUrl(backendUrl, selectedId, previewKey)}
                  alt={`${selectedId} verification preview`}
                  className="h-auto w-full rounded-lg border border-slate-300"
                />
              ) : (
                <div
                  ref={stageRef}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  className="relative cursor-crosshair select-none overflow-hidden rounded-lg border border-slate-300 bg-white"
                >
                  <img
                    src={getDatasetScanImageUrl(backendUrl, selectedId)}
                    alt={selectedId}
                    className="block h-auto w-full select-none"
                    draggable={false}
                  />

                  {boxes.map((box, idx) => {
                    const left = `${(box.xc - box.w / 2) * 100}%`;
                    const top = `${(box.yc - box.h / 2) * 100}%`;
                    const width = `${box.w * 100}%`;
                    const height = `${box.h * 100}%`;
                    const borderColor =
                      status === 'verified'
                        ? '#059669'
                        : status === 'uncertain'
                        ? '#d97706'
                        : '#0d9488';

                    return (
                      <div
                        key={`ann-box-${idx}`}
                        className="pointer-events-none absolute"
                        style={{
                          left,
                          top,
                          width,
                          height,
                          border: `2.5px solid ${borderColor}`,
                          backgroundColor: `${borderColor}18`,
                        }}
                      >
                        <span
                          className="absolute -top-5 left-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white"
                          style={{ backgroundColor: borderColor }}
                        >
                          #{idx + 1} underground_pipe
                        </span>
                      </div>
                    );
                  })}

                  {drawStart && drawCurrent && (
                    <div
                      className="pointer-events-none absolute border-2 border-dashed border-navy-900 bg-teal-400/20"
                      style={{
                        left: `${Math.min(drawStart.x, drawCurrent.x) * 100}%`,
                        top: `${Math.min(drawStart.y, drawCurrent.y) * 100}%`,
                        width: `${Math.abs(drawCurrent.x - drawStart.x) * 100}%`,
                        height: `${Math.abs(drawCurrent.y - drawStart.y) * 100}%`,
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Box List & Controls */}
        <div className="space-y-4 xl:col-span-3">
          <div className="panel-surface space-y-3 rounded-xl p-4">
            <div className="text-xs font-semibold text-navy-900">
              Bounding Boxes ({boxes.length})
            </div>

            {boxes.length === 0 ? (
              <p className="text-xs text-slate-500">
                No boxes yet. Drag across the visible pipe reflection to draw one.
              </p>
            ) : (
              <div className="space-y-2">
                {boxes.map((b, idx) => (
                  <div
                    key={`list-box-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[11px]"
                  >
                    <div>
                      <div className="font-semibold text-navy-900">
                        #{idx + 1} {b.class_name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {b.xc.toFixed(3)}, {b.yc.toFixed(3)}, {b.w.toFixed(3)}, {b.h.toFixed(3)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBoxes((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete box"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="block text-xs">
              <span className="font-medium text-slate-600">Verification Notes</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-navy-900 focus:border-teal-500 focus:outline-none"
              />
            </label>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSave('verified')}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Save & Mark Verified
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSave('uncertain')}
                  className="flex items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                >
                  <AlertTriangle className="h-3 w-3" />
                  Uncertain
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSave()}
                  className="flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Save className="h-3 w-3" />
                  Save Draft
                </button>
              </div>
            </div>

            {saveMessage && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700">
                {saveMessage}
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[10px] text-slate-600">
              <div className="font-semibold text-slate-500">YOLO Label (.txt):</div>
              {boxes.length > 0
                ? boxes.map(
                    (b, i) =>
                      `${i > 0 ? '\n' : ''}${b.class_id} ${b.xc.toFixed(6)} ${b.yc.toFixed(
                        6
                      )} ${b.w.toFixed(6)} ${b.h.toFixed(6)}`
                  )
                : '(empty)'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
