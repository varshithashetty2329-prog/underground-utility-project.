import React from 'react';
import { Menu, Radar, RefreshCw } from 'lucide-react';
import type { BackendHealthStatus, NavTab, UploadedScan } from '../types/gpr';
import { formatFriendlyScanName } from '../utils/friendlyNames';

interface TopBarProps {
  activeTab: NavTab;
  onOpenMobileNav: () => void;
  onNavigate: (tab: NavTab) => void;
  health: BackendHealthStatus;
  onCheckHealth: () => void;
  activeScan: UploadedScan | null;
}

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  home: {
    title: 'SubSurface AI',
    subtitle: "Know What's Beneath the Ground.",
  },
  scan: {
    title: 'Scan Underground',
    subtitle: 'Choose a ground scan image and check for possible underground pipes',
  },
  gallery: {
    title: 'Scan Gallery',
    subtitle: 'Browse available underground radar scans',
  },
  'find-pipes': {
    title: 'Find Underground Pipes',
    subtitle: 'Understand how SubSurface AI checks radar scans for buried objects',
  },
  'underground-view': {
    title: 'Underground View',
    subtitle: 'View verified underground target findings from your active scan',
  },
  'my-results': {
    title: 'My Results',
    subtitle: 'Plain-language summary of your underground scan analysis',
  },
  'developer-info': {
    title: 'Developer Information',
    subtitle: 'Technical status: YOLO model, dataset, API endpoints, and annotation tools',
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
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-navy-900 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-navy-900 sm:text-lg">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeScan && (
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-navy-800 hover:border-teal-300 hover:bg-teal-50/50 md:inline-flex"
            >
              <Radar className="h-3.5 w-3.5 text-teal-600" />
              <span className="max-w-[170px] truncate">
                {formatFriendlyScanName(activeScan.datasetScanId ?? activeScan.name)}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onCheckHealth}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              health.state === 'connected'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
                : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/70'
            }`}
            title="Check scanning service connection"
          >
            <span>
              {health.state === 'checking'
                ? 'Checking...'
                : health.state === 'connected'
                ? 'Service Ready'
                : 'Service Offline'}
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
