import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import { buildSamplePreviewDetections, SAMPLE_PRESET_SCANS } from '../data/sampleData';
import type { InferenceResult, PlatformSettings, UploadedScan } from '../types/gpr';
import { computeWaveVelocityMPerNs, formatDepth, UTILITY_CATEGORIES } from '../utils/physics';

interface ReportsPageProps {
  settings: PlatformSettings;
  activeScan: UploadedScan | null;
  latestInference: InferenceResult | null;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  settings,
  activeScan,
  latestInference,
}) => {
  const [projectTitle, setProjectTitle] = useState('Subsurface Utility Survey — Sector 4');
  const [siteLocation, setSiteLocation] = useState('Corridor A (Sample Survey Area)');
  const [engineerName, setEngineerName] = useState('Lead GPR Engineer');
  const [notes, setNotes] = useState(
    'Preliminary subsurface utility screening report. Verify all findings with field utility locates prior to excavation.'
  );

  const isLiveReport =
    latestInference?.status === 'completed' && latestInference.source === 'fastapi_yolo';

  const reportDetections = useMemo(() => {
    if (isLiveReport && latestInference) return latestInference.detections;
    return buildSamplePreviewDetections(SAMPLE_PRESET_SCANS[0]);
  }, [isLiveReport, latestInference]);

  const effectiveEps = activeScan?.dielectricConstant ?? settings.dielectricConstant;
  const effectiveTimeNs = activeScan?.timeWindowNs ?? settings.timeWindowNs;
  const effectiveLengthM = activeScan?.scanLengthM ?? settings.scanLengthM;
  const velocity = computeWaveVelocityMPerNs(effectiveEps);

  const exportJson = () => {
    const payload = {
      report_type: isLiveReport ? 'live_fastapi_yolo_report' : 'sample_demonstration_report',
      generated_at: new Date().toISOString(),
      disclaimer: isLiveReport
        ? 'Generated from live FastAPI YOLO predictions.'
        : 'SAMPLE DATA ONLY — NOT REAL AI PREDICTIONS OR FIELD MEASUREMENTS.',
      project_title: projectTitle,
      site_location: siteLocation,
      engineer: engineerName,
      scan_name: activeScan?.name ?? SAMPLE_PRESET_SCANS[0].name,
      calibration: {
        dielectric_constant: effectiveEps,
        wave_velocity_m_per_ns: Number(velocity.toFixed(4)),
        time_window_ns: effectiveTimeNs,
        scan_length_m: effectiveLengthM,
      },
      detections: reportDetections,
      notes,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gpr-utility-report-${isLiveReport ? 'live' : 'sample'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const header = [
      'id',
      'source',
      'category',
      'label',
      'confidence',
      'depth_m',
      'twtt_ns',
      'lateral_pos_m',
    ].join(',');
    const rows = reportDetections.map((d) =>
      [
        d.id,
        d.source,
        d.category,
        `"${d.label.replace(/"/g, '""')}"`,
        d.confidence !== null ? d.confidence.toFixed(4) : 'N/A_SAMPLE',
        d.estimatedDepthM,
        d.twoWayTravelTimeNs,
        d.lateralPositionM,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gpr-utility-detections-${isLiveReport ? 'live' : 'sample'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-4">
        {!isLiveReport && (
          <SampleNoticeBanner
            title="Generating Sample Demonstration Report"
            description="No live FastAPI YOLO predictions are loaded for this session, so the report preview below uses clearly marked sample reference data. Any exported file includes an explicit SAMPLE DATA disclaimer."
          />
        )}

        {/* Report Builder Form + Export Actions */}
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50"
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
              <span className="text-slate-400">Site / Corridor Location</span>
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

      {/* Rendered Report Preview Sheet */}
      <div className="panel-surface print-only-light rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-500/20 pb-5">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
              SubSurfaceAI Engineering Inspection Report
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">{projectTitle}</h2>
            <p className="mt-1 text-xs text-slate-400">
              Site: {siteLocation} · Operator: {engineerName} · Generated:{' '}
              {new Date().toLocaleDateString()}
            </p>
          </div>
          <DataSourceBadge source={isLiveReport ? 'fastapi_yolo' : 'sample'} />
        </div>

        {/* Calibration & Model Metadata */}
        <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-navy-950/70 p-4 font-mono text-xs sm:grid-cols-4">
          <div>
            <div className="text-[10px] text-slate-500">SCAN FILE</div>
            <div className="mt-1 truncate text-slate-200">
              {activeScan?.name ?? SAMPLE_PRESET_SCANS[0].name}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">SOIL DIELECTRIC (εᵣ)</div>
            <div className="mt-1 text-cyan-300">
              {effectiveEps.toFixed(1)} ({velocity.toFixed(3)} m/ns)
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">WINDOW / LENGTH</div>
            <div className="mt-1 text-slate-200">
              {effectiveTimeNs} ns / {effectiveLengthM} m
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">PREDICTION SOURCE</div>
            <div className="mt-1 text-slate-200">
              {isLiveReport ? latestInference?.modelName : 'Sample Demo Reference'}
            </div>
          </div>
        </div>

        {/* Detections Table */}
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-white">
            Utility Target Summary ({reportDetections.length})
          </h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-navy-950 font-mono text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Utility Class</th>
                  <th className="px-4 py-2.5">Est. Depth</th>
                  <th className="px-4 py-2.5">Lateral Pos</th>
                  <th className="px-4 py-2.5">TWTT</th>
                  <th className="px-4 py-2.5">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {reportDetections.map((det, idx) => {
                  const meta = UTILITY_CATEGORIES[det.category];
                  return (
                    <tr key={det.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-300">#{idx + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-white">{meta.name}</td>
                      <td className="px-4 py-2.5 font-mono text-cyan-300">
                        {formatDepth(det.estimatedDepthM, settings.depthUnit)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {det.lateralPositionM} m
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {det.twoWayTravelTimeNs} ns
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {det.confidence !== null
                          ? `${(det.confidence * 100).toFixed(1)}%`
                          : 'N/A (Sample)'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Notes & Disclaimer */}
        <div className="mt-6 rounded-xl border border-slate-800 bg-navy-950/60 p-4 text-xs leading-relaxed text-slate-300">
          <div className="font-semibold text-white">Engineering Notes & Disclaimer</div>
          <p className="mt-1">{notes}</p>
          {!isLiveReport && (
            <p className="mt-2 font-mono text-[11px] text-amber-300">
              NOTICE: This preview report contains sample reference entries only and does not
              represent real AI predictions or field measurements.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
