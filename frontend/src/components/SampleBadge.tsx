import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, Database, Radio } from 'lucide-react';

interface DataSourceBadgeProps {
  source: 'sample' | 'fastapi_yolo' | 'baseline' | 'dataset' | 'awaiting';
  className?: string;
}

export const DataSourceBadge: React.FC<DataSourceBadgeProps> = ({ source, className = '' }) => {
  if (source === 'fastapi_yolo') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-300 ${className}`}
      >
        <CheckCircle2 className="h-3 w-3" />
        LIVE YOLO MODEL
      </span>
    );
  }

  if (source === 'baseline') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-blue-400/40 bg-blue-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-200 ${className}`}
      >
        <Activity className="h-3 w-3" />
        BASELINE SIGNAL PROCESSING (NO ML)
      </span>
    );
  }

  if (source === 'dataset') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-cyan-200 ${className}`}
      >
        <Database className="h-3 w-3" />
        RESTORED GPR_DATASET
      </span>
    );
  }

  if (source === 'awaiting') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-cyan-300 ${className}`}
      >
        <Radio className="h-3 w-3" />
        AWAITING BACKEND
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-300 ${className}`}
    >
      <AlertTriangle className="h-3 w-3" />
      SAMPLE DATA (NOT AI)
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
  title = 'Sample Demonstration Data Active',
  description,
  variant = 'warning',
  action,
}) => {
  const isInfo = variant === 'info';
  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
        isInfo
          ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-100'
          : 'border-amber-400/30 bg-amber-500/10 text-amber-100'
      }`}
    >
      <div className="flex items-start gap-3">
        {isInfo ? (
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
        ) : (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        )}
        <div>
          <p className={`font-semibold ${isInfo ? 'text-cyan-200' : 'text-amber-200'}`}>{title}</p>
          <p
            className={`mt-0.5 text-xs leading-relaxed ${
              isInfo ? 'text-cyan-100/80' : 'text-amber-200/80'
            }`}
          >
            {description}
          </p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
};
