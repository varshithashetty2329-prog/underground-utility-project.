import React from 'react';
import { Info, Layers, Radar } from 'lucide-react';
import type {
  DatasetScanMetadata,
  InferenceResult,
  NavTab,
  UploadedScan,
} from '../types/gpr';
import { formatFriendlyScanName } from '../utils/friendlyNames';

interface UndergroundViewPageProps {
  datasetScans: DatasetScanMetadata[];
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
  onSelectDatasetScan: (scanId: string, goToTab?: NavTab) => void;
  onNavigate: (tab: NavTab) => void;
}

export const UndergroundViewPage: React.FC<UndergroundViewPageProps> = ({
  datasetScans,
  activeScan,
  latestInference,
  onSelectDatasetScan,
  onNavigate,
}) => {
  const scanInference =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference
      : null;

  const isAnalyzed = scanInference?.status === 'completed';
  const cleanedUrl =
    scanInference?.visualizations?.background_removed_data_url ??
    scanInference?.visualizations?.contrast_enhanced_data_url;
  const friendlyName = activeScan
    ? formatFriendlyScanName(activeScan.datasetScanId ?? activeScan.name)
    : null;

  return (
    <div className="space-y-6">
      {/* 1. Active Scan Detection Highlight */}
      <div className="panel-surface rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-navy-900">
              Active Scan Subsurface View {friendlyName ? `— ${friendlyName}` : ''}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Shows only genuine reflection areas found during scan analysis.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            Choose Another Scan
          </button>
        </div>

        {!activeScan || !isAnalyzed ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <Radar className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-navy-900">
              {activeScan
                ? `${friendlyName} has not been analyzed yet`
                : 'No scan has been analyzed yet'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Run an analysis in Scan Underground to highlight possible underground targets here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Go to Scan Underground
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="relative overflow-hidden rounded-xl border border-slate-300 bg-white">
                <img
                  src={cleanedUrl ?? activeScan.imageUrl}
                  alt={friendlyName ?? 'Analyzed ground scan'}
                  className="block h-auto w-full"
                />
                {(!activeScan.isDatasetAsset || Boolean(cleanedUrl)) &&
                  scanInference.detections.map((det, idx) => (
                    <div
                      key={det.id}
                      className="pointer-events-none absolute border-2 border-dashed border-teal-600 bg-teal-500/15"
                      style={{
                        left: `${det.bbox.x1 * 100}%`,
                        top: `${det.bbox.y1 * 100}%`,
                        width: `${(det.bbox.x2 - det.bbox.x1) * 100}%`,
                        height: `${(det.bbox.y2 - det.bbox.y1) * 100}%`,
                      }}
                    >
                      <span className="absolute -top-6 left-0 whitespace-nowrap rounded bg-teal-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                        Target Area #{idx + 1}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  What This View Shows
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-900">
                  {scanInference.detections.length > 0
                    ? `Dashed boxes mark ${scanInference.detections.length} strong underground reflection area(s) detected in ${friendlyName}.`
                    : `No strong reflection area stood out in ${friendlyName}.`}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                <div className="flex items-center gap-1.5 font-semibold text-navy-900">
                  <Info className="h-4 w-4 text-teal-600" />
                  Location & Map Note
                </div>
                <p className="mt-1.5">
                  Street map pins and GPS coordinates are not shown because the current scans do not
                  contain geographic GPS data. No locations are invented.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Verified Simulation Reference Setup Positions */}
      {datasetScans.length > 0 && (
        <div className="panel-surface rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-600" />
            <h3 className="text-base font-bold text-navy-900">
              Verified Reference Pipe Setups (From Dataset)
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            These 10 scans come from controlled test setups with known pipe positions. Click any
            circle to open that scan.
          </p>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
            <svg viewBox="0 0 920 210" className="h-48 w-full min-w-[640px]">
              <rect x="45" y="34" width="850" height="156" fill="#f3ece3" rx="8" />
              <line x1="45" y1="34" x2="895" y2="34" stroke="#16a34a" strokeWidth="4" />
              <text x="52" y="22" fill="#0f172a" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
                Ground Surface (Reference Test Setups — Shallowest to Deepest Left-to-Right)
              </text>

              {datasetScans.map((scan, idx) => {
                const cx = 92 + idx * 84;
                const cy = 44 + (scan.depth_center_m / 0.13) * 126;
                const isSelected = activeScan?.datasetScanId === scan.scan_id;
                return (
                  <g
                    key={scan.scan_id}
                    className="cursor-pointer"
                    onClick={() => onSelectDatasetScan(scan.scan_id, 'scan')}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 12 : 9}
                      fill={isSelected ? '#0d9488' : '#2563eb'}
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    />
                    <text
                      x={cx}
                      y={cy + 24}
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize="10.5"
                      fontWeight={isSelected ? '700' : '500'}
                      fontFamily="Inter, sans-serif"
                    >
                      Scan {String(idx + 1).padStart(2, '0')}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
