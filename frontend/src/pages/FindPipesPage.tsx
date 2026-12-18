import React from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  Radar,
  Sparkles,
} from 'lucide-react';
import type {
  BackendHealthStatus,
  InferenceResult,
  NavTab,
  UploadedScan,
} from '../types/gpr';
import { formatFriendlyScanName } from '../utils/friendlyNames';

interface FindPipesPageProps {
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  isBusy: boolean;
  onStartAnalysis: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
}

export const FindPipesPage: React.FC<FindPipesPageProps> = ({
  health,
  activeScan,
  latestInference,
  isBusy,
  onStartAnalysis,
  onNavigate,
}) => {
  const isConnected = health.state === 'connected';
  const yoloLoaded = Boolean(health.yoloReadiness?.trained_weights_found);

  const scanInference =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference
      : null;

  const isAnalyzed = scanInference?.status === 'completed';
  const friendlyName = activeScan
    ? formatFriendlyScanName(activeScan.datasetScanId ?? activeScan.name)
    : null;

  return (
    <div className="space-y-6">
      {/* Simple Plain-English Intro */}
      <div className="panel-surface rounded-2xl p-6">
        <h2 className="text-xl font-bold text-navy-900">
          How SubSurface AI Finds Possible Buried Pipes
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Ground-penetrating radar sends safe radio pulses into the soil and listens for echoes.
          Solid objects like underground metal pipes bounce those pulses back in characteristic
          arch shapes. SubSurface AI highlights strong underground echoes so you know where extra
          care is needed before digging.
        </p>
      </div>

      {/* Availability Status Cards (Plain Language) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="panel-surface rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Activity className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-navy-900">Basic Radar Signal Analysis</h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isConnected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isConnected ? 'Available' : 'Offline'}
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Cleans away flat reflections from the ground surface so buried pipe echoes stand out
            clearly for visual review.
          </p>
        </div>

        <div className="panel-surface rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-navy-900">Advanced AI Detection</h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                yoloLoaded
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {yoloLoaded ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Available
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  In Development
                </>
              )}
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {yoloLoaded
              ? 'Automated AI object detection is active and ready to identify pipe patterns.'
              : 'Advanced AI detection is currently under development. Basic radar signal analysis is available.'}
          </p>
        </div>
      </div>

      {/* Actual Detection Results for Current Scan */}
      <div className="panel-surface rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Current Scan Findings {friendlyName ? `— ${friendlyName}` : ''}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Results appear below once you run an analysis on a selected scan.
            </p>
          </div>

          {activeScan && isConnected && !isAnalyzed && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onStartAnalysis}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking Scan...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Check {friendlyName} Now
                </>
              )}
            </button>
          )}
        </div>

        {!activeScan ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
            <Radar className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-navy-900">No scan chosen yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Choose a scan first in Scan Underground to check for buried pipes.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Go to Scan Underground
            </button>
          </div>
        ) : !isAnalyzed ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
            <strong>{friendlyName}</strong> is selected, but analysis has not been run yet. Click{' '}
            <strong>Check {friendlyName} Now</strong> above or visit{' '}
            <strong>Scan Underground</strong>.
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
              <p className="text-sm font-bold text-navy-900">
                {scanInference.detections.length > 0
                  ? `Possible underground target detected (${scanInference.detections.length} reflection area${
                      scanInference.detections.length > 1 ? 's' : ''
                    } found).`
                  : 'No confirmed target identified in this scan.'}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {scanInference.source === 'fastapi_yolo'
                  ? 'Detected using the trained AI model.'
                  : 'Detected using Basic Radar Signal Analysis (high-energy underground echo after surface cleanup).'}
              </p>
            </div>

            {scanInference.detections.map((det, idx) => (
              <div
                key={det.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="text-sm font-bold text-navy-900">
                    Finding #{idx + 1}: Possible Buried Object Reflection
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    Strong underground radar reflection spotted near the middle of the scan.
                  </div>
                </div>
                {det.confidence !== null ? (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    AI Confidence: {(det.confidence * 100).toFixed(0)}%
                  </span>
                ) : (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    Signal Analysis Finding
                  </span>
                )}
              </div>
            ))}

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('underground-view')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
              >
                Open Underground View
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('my-results')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
              >
                Go to My Results
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
