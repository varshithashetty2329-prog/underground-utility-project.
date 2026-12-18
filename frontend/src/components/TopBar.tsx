import React from 'react';
import { Menu, RefreshCw, Server, UploadCloud } from 'lucide-react';
import type { BackendHealthStatus, NavTab, UploadedScan } from '../types/gpr';

interface TopBarProps {
  activeTab: NavTab;
  onOpenMobileNav: () => void;
  onNavigate: (tab: NavTab) => void;
  health: BackendHealthStatus;
  onCheckHealth: () => void;
  activeScan: UploadedScan | null;
}

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'GPR Utility Detection & Strike Prevention',
    subtitle:
      'Real-Time ML-Based GPR System for Underground Utility Detection & Mapping in Indian Cities',
  },
  scanner: {
    title: 'GPR B-Scan Scanner',
    subtitle: 'Upload radargrams, calibrate soil dielectric velocity & prepare YOLO inference',
  },
  'ai-detection': {
    title: 'AI Hyperbola Detection',
    subtitle: 'YOLOv8/YOLO bounding boxes, class confidence & depth estimation',
  },
  mapping: {
    title: 'Underground Utility Mapping',
    subtitle: 'Subsurface plan-view corridor layout, transect lines & depth profiling',
  },
  dataset: {
    title: 'Dataset Manager',
    subtitle: 'Manage GPR B-scan training splits & YOLO annotation schemas',
  },
  reports: {
    title: 'Engineering Scan Reports',
    subtitle: 'Generate printable & exportable subsurface utility inspection reports',
  },
  settings: {
    title: 'System & FastAPI Settings',
    subtitle: 'Configure Python FastAPI server, Colab YOLO weights & GPR physics parameters',
  },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onOpenMobileNav,
  onNavigate,
  health,
  onCheckHealth,
  activeScan,
}) => {
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-cyan-500/15 bg-navy-950/85 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="rounded-lg border border-slate-700/70 bg-navy-900 p-2 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-white sm:text-lg">{meta.title}</h1>
            <p className="hidden truncate text-xs text-slate-400 sm:block">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeScan && (
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="hidden items-center gap-2 rounded-lg border border-cyan-500/30 bg-navy-900 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/60 md:inline-flex"
            >
              <UploadCloud className="h-3.5 w-3.5 text-cyan-400" />
              <span className="max-w-[170px] truncate font-mono">{activeScan.name}</span>
              {activeScan.isSampleAsset && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  SAMPLE
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onCheckHealth}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              health.state === 'connected'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700/80 bg-navy-900 text-slate-300 hover:border-cyan-500/40'
            }`}
            title="Test Python FastAPI backend connection"
          >
            <Server className="h-3.5 w-3.5" />
            <span className="font-mono">
              {health.state === 'checking'
                ? 'Checking...'
                : health.state === 'connected'
                ? `FastAPI (${health.latencyMs ?? 0}ms)`
                : 'Backend: Offline'}
            </span>
            <RefreshCw
              className={`h-3 w-3 ${health.state === 'checking' ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>
    </header>
  );
};
