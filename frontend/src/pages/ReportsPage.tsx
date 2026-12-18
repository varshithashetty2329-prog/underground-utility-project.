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
    'GPR Underground Utility Detection — Analysis Report'
  );
  const [siteLocation, setSiteLocation] = useState('gpr_dataset Simulation Scan');
  const [engineerName, setEngineerName] = useState('Project Team');
  const [notes, setNotes] = useState(
    'Summary generated from verified dataset metadata and backend signal processing results.'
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
        ? 'yolo_model'
        : isBaseline
        ? 'baseline_signal_processing'
        : 'metadata_only',
      generated_at: new Date().toISOString(),
      project_title: projectTitle,
      site_location: siteLocation,
      prepared_by: engineerName,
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
        <SampleNoticeBanner
          variant="info"
          title="Actual Analysis Report Summary"
          description="Only verified metadata, signal statistics, and genuine backend detection outputs are included below. No values are fabricated."
        />

        <div className="panel-surface rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-semibold text-navy-900">Report Details & Export</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportCsv}
                disabled={reportDetections.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-navy-800 hover:bg-slate-50 disabled:opacity-40"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-teal-600" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-navy-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-teal-600" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block text-xs">
              <span className="font-medium text-slate-600">Report Title</span>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-navy-900 focus:border-teal-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-slate-600">Site / Source</span>
              <input
                type="text"
                value={siteLocation}
                onChange={(e) => setSiteLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-navy-900 focus:border-teal-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-slate-600">Prepared By</span>
              <input
                type="text"
                value={engineerName}
                onChange={(e) => setEngineerName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-navy-900 focus:border-teal-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="mt-3 block text-xs">
            <span className="font-medium text-slate-600">Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-navy-900 focus:border-teal-500 focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <div className="panel-surface print-only-light rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
              GPR Underground Utility Detection System
            </div>
            <h2 className="mt-1 text-xl font-bold text-navy-900">{projectTitle}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Source: {siteLocation} · Prepared By: {engineerName} · Date:{' '}
              {new Date().toLocaleDateString()}
            </p>
          </div>
          <DataSourceBadge
            source={isLiveYolo ? 'fastapi_yolo' : isBaseline ? 'baseline' : 'dataset'}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs sm:grid-cols-4">
          <div>
            <div className="text-[10px] text-slate-500">SCAN FILE</div>
            <div className="mt-1 truncate font-semibold text-navy-900">
              {activeScan?.name ?? 'None selected'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">WAVE VELOCITY</div>
            <div className="mt-1 font-semibold text-teal-700">
              εᵣ={effectiveEps.toFixed(1)} ({velocity.toFixed(3)} m/ns)
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">PIPE DEPTH (METADATA)</div>
            <div className="mt-1 text-navy-900">
              {selectedDatasetMeta
                ? `${selectedDatasetMeta.depth_center_m.toFixed(3)} m (top ${selectedDatasetMeta.top_depth_m.toFixed(3)} m)`
                : 'Custom upload'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">WORKFLOW</div>
            <div className="mt-1 text-navy-900">
              {isLiveYolo ? 'YOLO Model' : isBaseline ? 'Baseline Signal Processing' : 'Metadata Only'}
            </div>
          </div>
        </div>

        {latestInference?.signalStats && (
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs sm:grid-cols-4">
            <div>
              <span className="text-slate-500">Matrix:</span>{' '}
              <span className="font-semibold text-navy-900">
                {latestInference.signalStats.samples} × {latestInference.signalStats.traces}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Data Source:</span>{' '}
              <span className="font-semibold text-navy-900">{latestInference.dataSource}</span>
            </div>
            <div>
              <span className="text-slate-500">Raw RMS:</span>{' '}
              <span className="font-semibold text-navy-900">
                {latestInference.signalStats.raw_rms.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-slate-500">BG-Removed RMS:</span>{' '}
              <span className="font-semibold text-teal-700">
                {latestInference.signalStats.bg_removed_rms.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-navy-900">
            Analysis & Detection Summary ({reportDetections.length})
          </h3>
          {reportDetections.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              No processed detection regions for the active scan yet. Process a scan in the GPR
              Scanner page to populate this section.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Region</th>
                    <th className="px-4 py-2.5">Label</th>
                    <th className="px-4 py-2.5">TWTT</th>
                    <th className="px-4 py-2.5">Est. Depth</th>
                    <th className="px-4 py-2.5">Score / Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportDetections.map((det, idx) => (
                    <tr key={det.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-600">#{idx + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-navy-900">
                        {det.source === 'baseline_signal_processing'
                          ? det.label
                          : UTILITY_CATEGORIES[det.category].name}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">
                        {det.twoWayTravelTimeNs} ns
                      </td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-teal-700">
                        {formatDepth(det.estimatedDepthM, settings.depthUnit)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">
                        {det.confidence !== null
                          ? `${(det.confidence * 100).toFixed(1)}%`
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

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          <div className="font-semibold text-navy-900">Summary Notes</div>
          <p className="mt-1">{notes}</p>
        </div>
      </div>
    </div>
  );
};
