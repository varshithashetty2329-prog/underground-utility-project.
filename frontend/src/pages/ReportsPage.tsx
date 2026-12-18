import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import type {
  DatasetScanMetadata,
  InferenceResult,
  PlatformSettings,
  UploadedScan,
} from '../types/gpr';
import { computeWaveVelocityMPerNs, formatDepth, UTILITY_CATEGORIES } from '../utils/physics';

interface ReportsPageProps {
  settings: PlatformSettings;
  activeScan: UploadedScan | null;
  selectedDatasetMeta: DatasetScanMetadata | null;
  latestInference: InferenceResult | null;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  settings,
  activeScan,
  selectedDatasetMeta,
  latestInference,
}) => {
  const [projectTitle, setProjectTitle] = useState(
    'Subsurface Utility GPR Inspection & Strike Prevention Report'
  );
  const [siteLocation, setSiteLocation] = useState('gpr_dataset Controlled Simulation Corridor');
  const [engineerName, setEngineerName] = useState('GPR Engineering Team');
  const [notes, setNotes] = useState(
    'Generated from restored gpr_dataset metadata and signal processing output. Always validate underground utility positions before excavation.'
  );

  const isLiveYolo =
    latestInference?.status === 'completed' && latestInference.source === 'fastapi_yolo';
  const isBaseline =
    latestInference?.status === 'completed' &&
    latestInference.source === 'baseline_signal_processing';

  const reportDetections =
    latestInference && activeScan && latestInference.scanId === activeScan.id
      ? latestInference.detections
      : [];

  const effectiveEps = activeScan?.dielectricConstant ?? settings.dielectricConstant;
  const effectiveTimeNs =
    activeScan?.timeWindowNs ?? selectedDatasetMeta?.time_window_ns ?? settings.timeWindowNs;
  const effectiveLengthM = activeScan?.scanLengthM ?? settings.scanLengthM;
  const velocity = computeWaveVelocityMPerNs(effectiveEps);

  const exportJson = () => {
    const payload = {
      report_mode: isLiveYolo
        ? 'live_yolo_model'
        : isBaseline
        ? 'baseline_signal_processing'
        : 'metadata_only',
      generated_at: new Date().toISOString(),
      project_title: projectTitle,
      site_location: siteLocation,
      engineer: engineerName,
      scan_name: activeScan?.name ?? selectedDatasetMeta?.filename ?? 'None selected',
      dataset_metadata: selectedDatasetMeta ?? null,
      calibration: {
        dielectric_constant: effectiveEps,
        wave_velocity_m_per_ns: Number(velocity.toFixed(4)),
        time_window_ns: effectiveTimeNs,
        scan_length_m: effectiveLengthM,
      },
      signal_stats: latestInference?.signalStats ?? null,
      detections: reportDetections,
      notes,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gpr-report-${activeScan?.datasetScanId ?? 'scan'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const header = [
      'id',
      'source',
      'label',
      'confidence',
      'signal_energy_zscore',
      'twtt_ns',
      'estimated_depth_m',
      'lateral_pos_m',
    ].join(',');
    const rows = reportDetections.map((d) =>
      [
        d.id,
        d.source,
        `"${d.label.replace(/"/g, '""')}"`,
        d.confidence !== null ? d.confidence.toFixed(4) : 'N/A',
        d.signalEnergyZscore ?? '',
        d.twoWayTravelTimeNs,
        d.estimatedDepthM,
        d.lateralPositionM,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gpr-detections-${activeScan?.datasetScanId ?? 'scan'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-4">
        {!isLiveYolo && (
          <SampleNoticeBanner
            variant="info"
            title={
              isBaseline
                ? 'Report Built from Real Dataset Scan & Baseline Signal Processing'
                : 'Select and Process a Scan to Populate Detection Regions'
            }
            description="All scan parameters shown come directly from gpr_dataset/metadata.csv and FastAPI signal analysis. ML confidence values remain N/A until trained YOLO weights are loaded."
          />
        )}

        <div className="panel-surface rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Report Configuration & Export</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportCsv}
                disabled={reportDetections.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 disabled:opacity-40"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-cyan-400" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50"
              >
                <Download className="h-3.5 w-3.5 text-cyan-400" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-cyan-400"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block text-xs">
              <span className="text-slate-400">Project Title</span>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="text-slate-400">Site / Corridor</span>
              <input
                type="text"
                value={siteLocation}
                onChange={(e) => setSiteLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="text-slate-400">Prepared By</span>
              <input
                type="text"
                value={engineerName}
                onChange={(e) => setEngineerName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
          </div>

          <label className="mt-3 block text-xs">
            <span className="text-slate-400">Engineering Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Rendered Report */}
      <div className="panel-surface print-only-light rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-500/20 pb-5">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
              SubSurfaceAI — GPR Inspection Report
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">{projectTitle}</h2>
            <p className="mt-1 text-xs text-slate-400">
              Site: {siteLocation} · Prepared By: {engineerName} · Date:{' '}
              {new Date().toLocaleDateString()}
            </p>
          </div>
          <DataSourceBadge
            source={isLiveYolo ? 'fastapi_yolo' : isBaseline ? 'baseline' : 'dataset'}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-navy-950/70 p-4 font-mono text-xs sm:grid-cols-4">
          <div>
            <div className="text-[10px] text-slate-500">ACTIVE SCAN</div>
            <div className="mt-1 truncate text-slate-200">
              {activeScan?.name ?? 'No scan selected'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">PERMITTIVITY / VELOCITY</div>
            <div className="mt-1 text-cyan-300">
              εᵣ={effectiveEps.toFixed(1)} ({velocity.toFixed(3)} m/ns)
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">METADATA PIPE DEPTH</div>
            <div className="mt-1 text-slate-200">
              {selectedDatasetMeta
                ? `${selectedDatasetMeta.depth_center_m.toFixed(3)} m (top ${selectedDatasetMeta.top_depth_m.toFixed(3)} m)`
                : 'Custom upload'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">WORKFLOW</div>
            <div className="mt-1 text-slate-200">
              {isLiveYolo ? 'YOLO Model' : isBaseline ? 'Baseline Signal Energy' : 'Metadata Only'}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-white">
            Detected Reflection Regions ({reportDetections.length})
          </h3>
          {reportDetections.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">
              No processed detection regions for the current scan yet. Process a scan in the GPR
              Scanner tab to include anomaly regions and signal stats.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-navy-950 font-mono text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Region</th>
                    <th className="px-4 py-2.5">Label</th>
                    <th className="px-4 py-2.5">TWTT</th>
                    <th className="px-4 py-2.5">Est. Depth</th>
                    <th className="px-4 py-2.5">Signal / Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {reportDetections.map((det, idx) => (
                    <tr key={det.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-300">#{idx + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-white">
                        {det.source === 'baseline_signal_processing'
                          ? det.label
                          : UTILITY_CATEGORIES[det.category].name}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {det.twoWayTravelTimeNs} ns
                      </td>
                      <td className="px-4 py-2.5 font-mono text-cyan-300">
                        {formatDepth(det.estimatedDepthM, settings.depthUnit)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {det.confidence !== null
                          ? `${(det.confidence * 100).toFixed(1)}% conf`
                          : det.signalEnergyZscore !== undefined
                          ? `${det.signalEnergyZscore}σ (Baseline)`
                          : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-navy-950/60 p-4 text-xs leading-relaxed text-slate-300">
          <div className="font-semibold text-white">Engineering Notes</div>
          <p className="mt-1">{notes}</p>
        </div>
      </div>
    </div>
  );
};
