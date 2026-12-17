import React from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FileText,
  LayoutDashboard,
  Map,
  Radar,
  Settings,
  X,
} from 'lucide-react';
import type { NavTab } from '../types/gpr';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  backendConnected: boolean;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scanner', label: 'GPR Scanner', icon: Radar },
  { id: 'ai-detection', label: 'AI Detection', icon: Cpu },
  { id: 'mapping', label: 'Underground Mapping', icon: Map },
  { id: 'dataset', label: 'Dataset Manager', icon: Database },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  backendConnected,
}) => {
  const renderNavContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-navy-900 border-r border-cyan-500/15">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-cyan-500/15 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 text-navy-950 shadow-glow-cyan">
            <Activity className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white">
                SubSurface<span className="text-cyan-400">AI</span>
              </div>
              <div className="truncate font-mono text-[10px] uppercase tracking-wider text-slate-400">
                GPR Utility Suite
              </div>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-cyan-300 lg:inline-flex"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                if (isMobile) onCloseMobile();
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'border border-cyan-400/35 bg-gradient-to-r from-cyan-500/20 to-blue-600/15 text-cyan-200 shadow-glow-cyan'
                  : 'border border-transparent text-slate-400 hover:bg-navy-800/80 hover:text-slate-100'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-cyan-300'
                }`}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom Engine Status Card */}
      <div className="border-t border-cyan-500/15 p-3">
        <div
          className={`rounded-xl border border-slate-700/60 bg-navy-950/80 p-3 ${
            collapsed && !isMobile ? 'flex justify-center' : ''
          }`}
        >
          {collapsed && !isMobile ? (
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                backendConnected ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              title={backendConnected ? 'FastAPI Connected' : 'Sample / Local Mode'}
            />
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  YOLO Backend
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold ${
                    backendConnected ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      backendConnected ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  {backendConnected ? 'ONLINE' : 'STANDBY'}
                </span>
              </div>
              <p className="text-[11px] leading-snug text-slate-400">
                {backendConnected
                  ? 'FastAPI inference service connected.'
                  : 'Ready for Python FastAPI + Colab YOLO weights.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/80 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-72">{renderNavContent(true)}</div>
        </div>
      )}
    </>
  );
};
