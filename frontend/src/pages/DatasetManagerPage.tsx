import React, { useMemo, useState } from 'react';
import { Database, FileCode, HardDrive, Loader2, Search } from 'lucide-react';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import { fetchH5Inspection } from '../services/api';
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

  const futureDataYaml = `path: ./dataset
train: images/train
val: images/val

names:
  0: metal_pipe
  1: pvc_pipe
  2: power_cable
  3: telecom_fiber`;

  return (
    <div className="space-y-6">
      <SampleNoticeBanner
        variant="info"
        title="Restored `gpr_dataset` Inventory & HDF5 Simulation Inspector"
        description={
          datasetSummary
            ? `Dataset Root: ${datasetSummary.dataset_root}. Original dataset files are read-only and never modified or rerun. Click any row to inspect its 60 gprMax HDF5 simulation traces.`
            : 'Start the FastAPI backend to inspect the restored gpr_dataset directory, metadata.csv, and HDF5 simulation files.'
        }
      />

      {/* Inventory Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">B-Scan PNGs</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {datasetSummary?.png_count ?? 0}
          </div>
          <div className="mt-1 font-mono text-[10px] text-cyan-300">images/</div>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">NPY Matrices</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {datasetSummary?.npy_count ?? 0}
          </div>
          <div className="mt-1 font-mono text-[10px] text-cyan-300">data/</div>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">HDF5 Traces</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {datasetSummary?.h5_trace_count ?? 0}
          </div>
          <div className="mt-1 font-mono text-[10px] text-blue-300">simulations/*.h5</div>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">gprMax Inputs</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {datasetSummary?.gprmax_in_count ?? 0}
          </div>
          <div className="mt-1 font-mono text-[10px] text-blue-300">simulations/*.in</div>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">YOLO Labels</div>
          <div className="mt-2 text-2xl font-bold text-amber-300">
            {yoloReady?.annotation_file_count ?? 0}
          </div>
          <div className="mt-1 font-mono text-[10px] text-amber-300/80">
            {yoloReady?.trained_weights_found ? 'Weights ready' : 'Not annotated yet'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Catalog Table */}
        <div className="panel-surface overflow-hidden rounded-xl xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/15 px-4 py-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-cyan-400" />
              <span className="text-sm font-semibold text-white">
                `metadata.csv` Scan Catalog ({filtered.length})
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
                className="w-44 rounded-lg border border-slate-700 bg-navy-950 py-1 pl-8 pr-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          {isLoadingDataset ? (
            <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              Loading dataset inventory...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              {health.state === 'connected'
                ? 'No scans match your search.'
                : 'Connect FastAPI backend to load gpr_dataset records.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-navy-950/70 font-mono text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Filename</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Center Depth</th>
                    <th className="px-4 py-3">Traces</th>
                    <th className="px-4 py-3">H5 Files</th>
                    <th className="px-4 py-3">NPY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filtered.map((item) => (
                    <tr
                      key={item.scan_id}
                      onClick={() => void handleInspectScan(item)}
                      className={`cursor-pointer transition ${
                        selectedScan?.scan_id === item.scan_id
                          ? 'bg-cyan-500/10'
                          : 'hover:bg-navy-800/40'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-cyan-300">{item.filename}</td>
                      <td className="px-4 py-3 font-mono text-slate-200">{item.object_type}</td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {item.depth_center_m.toFixed(3)} m
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">{item.num_traces}</td>
                      <td className="px-4 py-3 font-mono text-blue-300">
                        {item.assets.h5_trace_count}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {item.assets.npy_available ? 'Yes' : 'No (H5)'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Live H5 Inspector + Future YOLO Structure */}
        <div className="space-y-5 xl:col-span-5">
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">HDF5 Simulation Inspector</h2>
              </div>
              {selectedScan && (
                <span className="font-mono text-xs text-cyan-300">{selectedScan.scan_id}</span>
              )}
            </div>

            {isLoadingH5 ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                Reading `.h5` attributes via h5py...
              </div>
            ) : h5Error ? (
              <p className="mt-3 text-xs text-red-300">{h5Error}</p>
            ) : h5Info ? (
              <div className="mt-3 space-y-2.5 font-mono text-[11px]">
                <div className="rounded-lg bg-navy-950/80 p-3 text-slate-300">
                  <div>
                    <span className="text-slate-500">Title:</span> {h5Info.title}
                  </div>
                  <div>
                    <span className="text-slate-500">gprMax:</span> v{h5Info.gprmax_version} ·{' '}
                    {h5Info.trace_count} traces ({h5Info.first_file} → {h5Info.last_file})
                  </div>
                  <div>
                    <span className="text-slate-500">Iterations / dt:</span> {h5Info.iterations} @{' '}
                    {h5Info.dt_s.toExponential(3)} s
                  </div>
                  <div>
                    <span className="text-slate-500">Rx X Range:</span>{' '}
                    {h5Info.rx_x_range_m[0]?.toFixed(3)} m → {h5Info.rx_x_range_m[1]?.toFixed(3)} m
                  </div>
                  <div>
                    <span className="text-slate-500">Fields:</span>{' '}
                    {h5Info.available_field_components.join(', ')}
                  </div>
                  <div>
                    <span className="text-slate-500">Ez (Trace 1):</span> min{' '}
                    {h5Info.sample_trace_ez_stats.min.toFixed(1)}, max{' '}
                    {h5Info.sample_trace_ez_stats.max.toFixed(1)}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-400">
                Click any scan row in the catalog to inspect its gprMax HDF5 simulation headers.
              </p>
            )}
          </div>

          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <FileCode className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">
                Future YOLO Training Structure (`dataset/` + `models/`)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Place annotated YOLO labels in <code className="font-mono">dataset/</code> and
              trained weights at <code className="font-mono">models/best.pt</code> to activate ML
              predictions automatically.
            </p>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-navy-950 p-3 font-mono text-[11px] text-cyan-200">
              {futureDataYaml}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
