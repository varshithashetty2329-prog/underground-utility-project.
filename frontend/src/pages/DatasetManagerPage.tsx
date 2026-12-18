import React, { useMemo, useState } from 'react';
import { Database, FolderTree, HardDrive, Loader2, Pencil, Search } from 'lucide-react';
import { AnnotationStudio } from '../components/AnnotationStudio';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import { fetchH5Inspection, getDatasetScanImageUrl } from '../services/api';
import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  DatasetSummaryResponse,
  H5InspectionResponse,
  PlatformSettings,
} from '../types/gpr';

interface DatasetManagerPageProps {
  settings: PlatformSettings;
  health: BackendHealthStatus;
  datasetSummary: DatasetSummaryResponse | null;
  datasetScans: DatasetScanMetadata[];
  isLoadingDataset: boolean;
}

export const DatasetManagerPage: React.FC<DatasetManagerPageProps> = ({
  settings,
  health,
  datasetSummary,
  datasetScans,
  isLoadingDataset,
}) => {
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'catalog' | 'annotate'>('catalog');
  const [selectedScan, setSelectedScan] = useState<DatasetScanMetadata | null>(
    datasetScans[0] ?? null
  );
  const [h5Info, setH5Info] = useState<H5InspectionResponse | null>(null);
  const [isLoadingH5, setIsLoadingH5] = useState(false);
  const [h5Error, setH5Error] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return datasetScans;
    return datasetScans.filter(
      (s) =>
        s.scan_id.toLowerCase().includes(q) ||
        s.filename.toLowerCase().includes(q) ||
        s.object_type.toLowerCase().includes(q)
    );
  }, [datasetScans, query]);

  const handleInspectScan = async (scan: DatasetScanMetadata) => {
    setSelectedScan(scan);
    setH5Error(null);
    setIsLoadingH5(true);
    try {
      const info = await fetchH5Inspection(settings.backendUrl, scan.scan_id);
      setH5Info(info);
    } catch (err) {
      setH5Info(null);
      setH5Error(err instanceof Error ? err.message : 'Unable to inspect H5 trace files.');
    } finally {
      setIsLoadingH5(false);
    }
  };

  const yoloReady = datasetSummary?.yolo_readiness ?? health.yoloReadiness;
  const activePreviewScan = selectedScan ?? datasetScans[0] ?? null;

  return (
    <div className="space-y-6">
      <SampleNoticeBanner
        variant="info"
        title="GPR Dataset Overview & Scan Preview"
        description={
          datasetSummary
            ? `Connected to ${datasetSummary.dataset_root}. Select any scan to preview its B-scan image, metadata, and HDF5 simulation headers.`
            : 'Start the FastAPI backend to load dataset counts, images, and metadata.'
        }
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setViewMode('catalog')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'catalog'
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-300 bg-white text-navy-800 hover:bg-slate-50'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              Dataset Explorer
            </button>
            <button
              type="button"
              onClick={() => setViewMode('annotate')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'annotate'
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-300 bg-white text-navy-800 hover:bg-slate-50'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              Annotation Studio ({yoloReady?.draft_annotation_count ?? 0})
            </button>
          </div>
        }
      />

      {viewMode === 'annotate' ? (
        <AnnotationStudio
          backendUrl={settings.backendUrl}
          backendConnected={health.state === 'connected'}
        />
      ) : (
        <>
          {/* File Counts & Structure */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="panel-surface rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">B-Scan Images</div>
              <div className="mt-2 text-2xl font-bold text-navy-900">
                {datasetSummary?.png_count ?? 0}
              </div>
              <div className="mt-1 font-mono text-[11px] text-teal-700">images/*.png</div>
            </div>
            <div className="panel-surface rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">NumPy Matrices</div>
              <div className="mt-2 text-2xl font-bold text-navy-900">
                {datasetSummary?.npy_count ?? 0}
              </div>
              <div className="mt-1 font-mono text-[11px] text-teal-700">data/*.npy</div>
            </div>
            <div className="panel-surface rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">HDF5 Traces</div>
              <div className="mt-2 text-2xl font-bold text-navy-900">
                {datasetSummary?.h5_trace_count ?? 0}
              </div>
              <div className="mt-1 font-mono text-[11px] text-blue-700">simulations/*.h5</div>
            </div>
            <div className="panel-surface rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">gprMax Configs</div>
              <div className="mt-2 text-2xl font-bold text-navy-900">
                {datasetSummary?.gprmax_in_count ?? 0}
              </div>
              <div className="mt-1 font-mono text-[11px] text-blue-700">simulations/*.in</div>
            </div>
            <div className="panel-surface rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">YOLO Labels</div>
              <div className="mt-2 text-2xl font-bold text-navy-900">
                {yoloReady?.annotation_file_count ?? 0}
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-500">
                {yoloReady?.draft_annotation_count ?? 0} draft(s) saved
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Scan Table */}
            <div className="panel-surface overflow-hidden rounded-xl xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-teal-600" />
                  <span className="text-sm font-semibold text-navy-900">
                    Dataset Scans ({filtered.length})
                  </span>
                  <DataSourceBadge source={datasetScans.length > 0 ? 'dataset' : 'awaiting'} />
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter scans..."
                    className="w-44 rounded-lg border border-slate-300 bg-white py-1 pl-8 pr-2.5 text-xs text-navy-900 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {isLoadingDataset ? (
                <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                  Loading dataset records...
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  {health.state === 'connected'
                    ? 'No scans match your search.'
                    : 'Connect FastAPI backend to load gpr_dataset records.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Filename</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Center Depth</th>
                        <th className="px-4 py-3">Traces</th>
                        <th className="px-4 py-3">H5 Files</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filtered.map((item) => {
                        const isSelected = activePreviewScan?.scan_id === item.scan_id;
                        return (
                          <tr
                            key={item.scan_id}
                            onClick={() => void handleInspectScan(item)}
                            className={`cursor-pointer transition ${
                              isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="px-4 py-3 font-mono font-semibold text-navy-900">
                              {item.filename}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{item.object_type}</td>
                            <td className="px-4 py-3 font-mono text-slate-700">
                              {item.depth_center_m.toFixed(3)} m
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-600">
                              {item.num_traces}
                            </td>
                            <td className="px-4 py-3 font-mono text-blue-700">
                              {item.assets.h5_trace_count}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right: Selected Scan Image Preview + Structure + H5 Inspector */}
            <div className="space-y-5 xl:col-span-5">
              {activePreviewScan && health.state === 'connected' && (
                <div className="panel-surface overflow-hidden rounded-xl">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                    <span className="font-mono text-xs font-semibold text-navy-900">
                      Preview: {activePreviewScan.filename}
                    </span>
                    <span className="text-xs text-slate-500">
                      Depth {activePreviewScan.depth_center_m.toFixed(2)} m
                    </span>
                  </div>
                  <div className="bg-slate-100 p-3">
                    <img
                      src={getDatasetScanImageUrl(settings.backendUrl, activePreviewScan.scan_id)}
                      alt={activePreviewScan.filename}
                      className="h-auto w-full rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="panel-surface rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-4 w-4 text-teal-600" />
                    <h2 className="text-sm font-semibold text-navy-900">
                      HDF5 Simulation Details
                    </h2>
                  </div>
                  {activePreviewScan && (
                    <span className="font-mono text-xs text-teal-700">
                      {activePreviewScan.scan_id}
                    </span>
                  )}
                </div>

                {isLoadingH5 ? (
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                    Reading HDF5 trace headers...
                  </div>
                ) : h5Error ? (
                  <p className="mt-3 text-xs text-red-600">{h5Error}</p>
                ) : h5Info ? (
                  <div className="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
                    <div>Title: {h5Info.title}</div>
                    <div>
                      gprMax v{h5Info.gprmax_version} · {h5Info.trace_count} traces (
                      {h5Info.first_file} → {h5Info.last_file})
                    </div>
                    <div>
                      Samples: {h5Info.iterations} · dt: {h5Info.dt_s.toExponential(3)} s
                    </div>
                    <div>Fields: {h5Info.available_field_components.join(', ')}</div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    Click any scan row to inspect its HDF5 trace metadata.
                  </p>
                )}
              </div>

              <div className="panel-surface rounded-xl p-5">
                <div className="flex items-center gap-2">
                  <FolderTree className="h-4 w-4 text-teal-600" />
                  <h2 className="text-sm font-semibold text-navy-900">Dataset Directory Layout</h2>
                </div>
                <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
{`gpr_dataset/gpr_dataset/
  ├── metadata.csv        (${datasetSummary?.scan_count ?? 10} records)
  ├── images/             (${datasetSummary?.png_count ?? 10} PNG B-scans)
  ├── data/               (${datasetSummary?.npy_count ?? 1} .npy matrix)
  └── simulations/        (${datasetSummary?.gprmax_in_count ?? 5} .in, ${datasetSummary?.h5_trace_count ?? 600} .h5)`}
                </pre>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
