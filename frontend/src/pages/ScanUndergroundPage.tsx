import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  UploadCloud,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  InferenceResult,
  NavTab,
  UploadedScan,
} from '../types/gpr';
import { formatFriendlyScanName } from '../utils/friendlyNames';

interface ScanUndergroundPageProps {
  health: BackendHealthStatus;
  activeScan: UploadedScan | null;
  datasetScans: DatasetScanMetadata[];
  isLoadingDataset: boolean;
  datasetError: string | null;
  isBusy: boolean;
  latestInference: InferenceResult | null;
  onUploadFile: (file: File) => void;
  onSelectDatasetScan: (scanId: string) => void;
  onStartAnalysis: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
}

export const ScanUndergroundPage: React.FC<ScanUndergroundPageProps> = ({
  health,
  activeScan,
  datasetScans,
  isLoadingDataset,
  datasetError,
  isBusy,
  latestInference,
  onUploadFile,
  onSelectDatasetScan,
  onStartAnalysis,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [viewCleaned, setViewCleaned] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload an image file (PNG or JPG).');
      return;
    }
    setUploadError(null);
    setViewCleaned(false);
    onUploadFile(file);
  };

  const scanInference =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference
      : null;

  const isAnalysisComplete = scanInference?.status === 'completed';
  const cleanedImageUrl =
    scanInference?.visualizations?.background_removed_data_url ??
    scanInference?.visualizations?.contrast_enhanced_data_url;

  const displayedImageUrl = useMemo(() => {
    if (!activeScan) return '';
    if (viewCleaned && cleanedImageUrl) return cleanedImageUrl;
    return activeScan.imageUrl;
  }, [activeScan, viewCleaned, cleanedImageUrl]);

  const friendlyName = activeScan
    ? formatFriendlyScanName(activeScan.datasetScanId ?? activeScan.name)
    : 'No scan chosen yet';

  return (
    <div className="space-y-6">
      {datasetError && health.state !== 'connected' && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            The scanning service is currently offline. Please start the backend server so available
            scans can load.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Simple Scan Selection & Start Analysis */}
        <div className="space-y-5 lg:col-span-5">
          <div className="panel-surface rounded-2xl p-6">
            <h2 className="text-lg font-bold text-navy-900">1. Choose a Ground Scan</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select one of the available scans below, or upload your own radar scan image.
            </p>

            {isLoadingDataset ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                Loading available scans...
              </div>
            ) : datasetScans.length > 0 ? (
              <label className="mt-4 block">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Available Pipe Scans
                </span>
                <select
                  value={activeScan?.datasetScanId ?? ''}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setViewCleaned(false);
                    onSelectDatasetScan(e.target.value);
                  }}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-navy-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="" disabled>
                    -- Choose a scan --
                  </option>
                  {datasetScans.map((scan) => (
                    <option key={scan.scan_id} value={scan.scan_id}>
                      {formatFriendlyScanName(scan.scan_id)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No preloaded scans available while service is offline.
              </p>
            )}

            <div className="mt-5 border-t border-slate-200 pt-5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3.5 text-sm font-semibold text-navy-800 transition hover:border-teal-500 hover:bg-teal-50/40"
              >
                <UploadCloud className="h-5 w-5 text-teal-600" />
                Upload Your Own Scan Image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}
            </div>
          </div>

          {/* Step 2: Start Analysis & Clear Status */}
          <div className="panel-surface rounded-2xl p-6">
            <h2 className="text-lg font-bold text-navy-900">2. Run Underground Check</h2>
            <p className="mt-1 text-sm text-slate-600">
              Click below to clean the radar signal and check for possible buried objects.
            </p>

            <button
              type="button"
              disabled={!activeScan || isBusy || health.state !== 'connected'}
              onClick={async () => {
                await onStartAnalysis();
                setViewCleaned(true);
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Analysis...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start Analysis
                </>
              )}
            </button>

            {/* Clear Plain-English Status Card */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Analysis Status
              </div>

              {isBusy ? (
                <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-blue-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysis is currently running. Please wait...
                </div>
              ) : isAnalysisComplete ? (
                <div className="mt-2 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Analysis complete for {friendlyName}.
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {scanInference.detections.length > 0
                      ? `Found ${scanInference.detections.length} reflection area(s) worth reviewing before digging.`
                      : 'No strong underground reflection stood out in this scan.'}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('my-results')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      See My Results
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('underground-view')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100"
                    >
                      Open Underground View
                    </button>
                  </div>
                </div>
              ) : scanInference?.status === 'error' ? (
                <div className="mt-2 text-sm text-red-700">
                  Could not complete analysis: {scanInference.errorMessage}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-600">
                  {activeScan
                    ? `${friendlyName} is selected and ready to analyze.`
                    : 'Choose a scan above to get started.'}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Selected Radar Image Display */}
        <div className="lg:col-span-7">
          <div className="panel-surface overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-navy-900">{friendlyName}</h3>
                <p className="text-xs text-slate-500">
                  {viewCleaned && cleanedImageUrl
                    ? 'Cleaned Signal View (surface glare reduced to show underground curves)'
                    : 'Original Ground Radar Image'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {cleanedImageUrl && (
                  <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setViewCleaned(false)}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        !viewCleaned ? 'bg-teal-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      Original
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewCleaned(true)}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        viewCleaned ? 'bg-teal-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      Cleaned View
                    </button>
                  </div>
                )}

                <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                    className="p-1.5 text-slate-600 hover:text-navy-900"
                    title="Zoom out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="px-2 text-xs font-medium text-slate-700">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                    className="p-1.5 text-slate-600 hover:text-navy-900"
                    title="Zoom in"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-auto bg-slate-100 p-4">
              {activeScan ? (
                <div
                  className="relative mx-auto overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm transition-all"
                  style={{ width: `${zoom * 100}%`, minWidth: '340px' }}
                >
                  <img
                    src={displayedImageUrl}
                    alt={friendlyName}
                    className="block h-auto w-full select-none"
                  />

                  {/* Show genuine detected regions cleanly when viewing cleaned/uploaded image */}
                  {isAnalysisComplete &&
                    (!activeScan.isDatasetAsset || viewCleaned) &&
                    scanInference.detections.map((det) => (
                      <div
                        key={det.id}
                        className="pointer-events-none absolute border-2 border-dashed border-teal-600 bg-teal-500/10"
                        style={{
                          left: `${det.bbox.x1 * 100}%`,
                          top: `${det.bbox.y1 * 100}%`,
                          width: `${(det.bbox.x2 - det.bbox.x1) * 100}%`,
                          height: `${(det.bbox.y2 - det.bbox.y1) * 100}%`,
                        }}
                      >
                        <span className="absolute -top-6 left-0 whitespace-nowrap rounded bg-teal-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Possible Underground Target
                        </span>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
                  <UploadCloud className="h-10 w-10 text-slate-400" />
                  <p className="mt-3 text-sm font-medium text-navy-900">No scan selected yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Pick a scan from the dropdown on the left to view it here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
