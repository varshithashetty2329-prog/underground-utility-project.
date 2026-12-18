import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, Database, Info, Radio } from 'lucide-react';

interface DataSourceBadgeProps {
  source: 'sample' | 'fastapi_yolo' | 'baseline' | 'dataset' | 'awaiting';
  className?: string;
}

export const DataSourceBadge: React.FC<DataSourceBadgeProps> = ({ source, className = '' }) => {
  if (source === 'fastapi_yolo') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ${className}`}
      >
        <CheckCircle2 className="h-3 w-3" />
        YOLO Model Active
      </span>
    );
  }

  if (source === 'baseline') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ${className}`}
      >
        <Activity className="h-3 w-3" />
        Baseline Signal Processing
      </span>
    );
  }

  if (source === 'dataset') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 ${className}`}
      >
        <Database className="h-3 w-3" />
        gpr_dataset
      </span>
    );
  }

  if (source === 'awaiting') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ${className}`}
      >
        <Radio className="h-3 w-3" />
        Awaiting Backend
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ${className}`}
    >
      <AlertTriangle className="h-3 w-3" />
      Offline Preview
    </span>
  );
};

interface SampleNoticeBannerProps {
  title?: string;
  description: string;
  variant?: 'warning' | 'info';
  action?: React.ReactNode;
}

export const SampleNoticeBanner: React.FC<SampleNoticeBannerProps> = ({
  title = 'System Notice',
  description,
  variant = 'info',
  action,
}) => {
  const isWarning = variant === 'warning';
  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between ${
        isWarning
          ? 'border-amber-200 bg-amber-50/80 text-amber-950'
          : 'border-teal-200 bg-teal-50/70 text-navy-900'
      }`}
    >
      <div className="flex items-start gap-3">
        {isWarning ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
        )}
        <div>
          <p className="font-semibold text-navy-900">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{description}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
};
