import React, { useState } from 'react';
import { Eye, Loader2, Radar, X } from 'lucide-react';
import { getDatasetScanImageUrl } from '../services/api';
import type { BackendHealthStatus, DatasetScanMetadata, NavTab } from '../types/gpr';
import { formatFriendlyScanName } from '../utils/friendlyNames';

interface ScanGalleryPageProps {
  backendUrl: string;
  health: BackendHealthStatus;
  datasetScans: DatasetScanMetadata[];
  isLoadingDataset: boolean;
  onSelectDatasetScan: (scanId: string, goToTab?: NavTab) => void;
}

export const ScanGalleryPage: React.FC<ScanGalleryPageProps> = ({
  backendUrl,
  health,
  datasetScans,
  isLoadingDataset,
  onSelectDatasetScan,
}) => {
  const [inspectingScan, setInspectingScan] = useState<DatasetScanMetadata | null>(null);

  if (health.state !== 'connected') {
    return (
      <div className="panel-surface rounded-2xl p-8 text-center">
        <h2 className="text-base font-bold text-navy-900">Scan Gallery Unavailable Offline</h2>
        <p className="mt-1 text-sm text-slate-600">
          Start the FastAPI backend to browse and inspect the available ground radar scans.
        </p>
      </div>
    );
  }

  if (isLoadingDataset) {
    return (
      <div className="panel-surface flex items-center justify-center gap-2 rounded-2xl p-12 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Loading scan gallery...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="panel-surface rounded-2xl p-5">
        <h2 className="text-base font-bold text-navy-900">
          Available Underground Radar Scans ({datasetScans.length})
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Click any scan below to inspect it closely or open it in Scan Underground for analysis.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {datasetScans.map((scan) => {
          const friendlyTitle = formatFriendlyScanName(scan.scan_id);
          const imgUrl = getDatasetScanImageUrl(backendUrl, scan.scan_id);
          return (
            <div key={scan.scan_id} className="panel-surface overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() => setInspectingScan(scan)}
                className="block w-full bg-slate-100 p-3 text-left transition hover:bg-slate-200/60"
              >
                <img
                  src={imgUrl}
                  alt={friendlyTitle}
                  className="h-44 w-full rounded-xl border border-slate-200 bg-white object-contain"
                />
              </button>

              <div className="space-y-3 p-4">
                <div>
                  <h3 className="text-base font-bold text-navy-900">{friendlyTitle}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Simulated buried pipe ground scan
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectingScan(scan)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5 text-teal-600" />
                    Inspect Scan
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectDatasetScan(scan.scan_id, 'scan')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <Radar className="h-3.5 w-3.5" />
                    Analyze
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Simple Inspection Modal */}
      {inspectingScan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-navy-900">
                  {formatFriendlyScanName(inspectingScan.scan_id)}
                </h3>
                <p className="text-xs text-slate-500">
                  Curved bright/dark arches in the scan can indicate buried pipes beneath the
                  surface.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingScan(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                aria-label="Close scan preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-slate-100 p-4">
              <img
                src={getDatasetScanImageUrl(backendUrl, inspectingScan.scan_id)}
                alt={formatFriendlyScanName(inspectingScan.scan_id)}
                className="mx-auto max-h-[65vh] w-auto rounded-xl border border-slate-300 bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setInspectingScan(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = inspectingScan.scan_id;
                  setInspectingScan(null);
                  onSelectDatasetScan(id, 'scan');
                }}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Analyze This Scan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
