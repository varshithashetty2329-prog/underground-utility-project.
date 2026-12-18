import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Printer,
  Radar,
} from 'lucide-react';
import type { InferenceResult, NavTab, UploadedScan } from '../types/gpr';
import { formatFriendlyScanName } from '../utils/friendlyNames';

interface MyResultsPageProps {
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  onNavigate: (tab: NavTab) => void;
}

export const MyResultsPage: React.FC<MyResultsPageProps> = ({
  activeScan,
  latestInference,
  onNavigate,
}) => {
  const scanInference =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference
      : null;

  const isAnalyzed = scanInference?.status === 'completed';
  const count = scanInference?.detections.length ?? 0;
  const friendlyName = activeScan
    ? formatFriendlyScanName(activeScan.datasetScanId ?? activeScan.name)
    : 'No scan selected';

  const downloadSummary = () => {
    if (!scanInference || !activeScan) return;
    const summaryText =
      count > 0
        ? 'Possible underground target detected. Further inspection recommended.'
        : 'No confirmed target identified. Further inspection recommended.';

    const payload = {
      product: 'SubSurface AI',
      scan: friendlyName,
      analyzed_at: scanInference.timestamp,
      summary: summaryText,
      findings_count: count,
      analysis_method:
        scanInference.source === 'fastapi_yolo'
          ? 'Trained AI Detection'
          : 'Basic Radar Signal Analysis',
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `subsurface-ai-result-${activeScan.datasetScanId ?? 'scan'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activeScan || !isAnalyzed) {
    return (
      <div className="panel-surface rounded-2xl p-10 text-center">
        <ClipboardCheck className="mx-auto h-10 w-10 text-teal-600" />
        <h2 className="mt-3 text-lg font-bold text-navy-900">No Scan Results Ready Yet</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
          Select a scan and click <strong>Start Analysis</strong> in Scan Underground to generate an
          easy-to-read summary here.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Radar className="h-4 w-4" />
          Go to Scan Underground
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Showing plain-language results for <strong className="text-navy-900">{friendlyName}</strong>
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={downloadSummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-teal-600" />
            Download Summary
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Results
          </button>
        </div>
      </div>

      {/* Plain-English Result Card */}
      <div className="panel-surface print-only-light rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
              SubSurface AI · Scan Summary
            </div>
            <h2 className="mt-1 text-2xl font-bold text-navy-900">{friendlyName}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Checked on {new Date(scanInference.timestamp).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Main Plain-Language Outcome */}
        <div
          className={`mt-6 rounded-2xl border p-5 ${
            count > 0
              ? 'border-amber-200 bg-amber-50/70'
              : 'border-emerald-200 bg-emerald-50/70'
          }`}
        >
          <div className="flex items-start gap-3">
            {count > 0 ? (
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            )}
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-navy-900">
                {count > 0
                  ? 'Possible underground target detected.'
                  : 'No confirmed target identified.'}
              </h3>
              <p className="text-sm font-medium text-navy-800">
                Further inspection recommended.
              </p>
              <p className="text-sm leading-relaxed text-slate-600">
                {count > 0
                  ? `The radar scan showed ${count} distinct underground reflection area${
                      count > 1 ? 's' : ''
                    } after removing surface clutter. Before digging, verify the area using standard utility marking or cautious test digging.`
                  : 'No standout reflection area crossed the detection threshold in this scan. However, some underground lines can appear faint depending on soil moisture—always follow standard safe digging checks.'}
              </p>
            </div>
          </div>
        </div>

        {/* Simple Details Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-medium text-slate-500">Scan Checked</div>
            <div className="mt-1 text-base font-bold text-navy-900">{friendlyName}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-medium text-slate-500">Method Used</div>
            <div className="mt-1 text-base font-bold text-navy-900">
              {scanInference.source === 'fastapi_yolo'
                ? 'Advanced AI Detection'
                : 'Basic Radar Signal Analysis'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-medium text-slate-500">Areas Flagged</div>
            <div className="mt-1 text-base font-bold text-teal-700">{count}</div>
          </div>
        </div>

        <div className="no-print mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('underground-view')}
            className="rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
          >
            View Highlighted Scan
          </button>
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            Check Another Scan
          </button>
        </div>
      </div>
    </div>
  );
};
