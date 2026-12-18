import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Compass,
  Home,
  Images,
  Layers,
  Radar,
  Search,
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

const PUBLIC_NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scan', label: 'Scan Underground', icon: Radar },
  { id: 'gallery', label: 'Scan Gallery', icon: Images },
  { id: 'find-pipes', label: 'Find Underground Pipes', icon: Search },
  { id: 'underground-view', label: 'Underground View', icon: Layers },
  { id: 'my-results', label: 'My Results', icon: ClipboardCheck },
];

const DEV_NAV_ITEM = {
  id: 'developer-info' as NavTab,
  label: 'Developer Information',
  icon: Code2,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  backendConnected,
}) => {
  const renderNavButton = (
    item: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> },
    isMobile: boolean
  ) => {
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
        className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
            : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 ${
            isActive ? 'text-teal-600' : 'text-slate-400 group-hover:text-navy-800'
          }`}
        />
        {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
      </button>
    );
  };

  const renderNavContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <button
          type="button"
          onClick={() => {
            onSelectTab('home');
            if (isMobile) onCloseMobile();
          }}
          className="flex items-center gap-3 overflow-hidden text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white">
            <Compass className="h-5 w-5 text-teal-400" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-navy-900">
                SubSurface <span className="text-teal-600">AI</span>
              </div>
              <div className="truncate text-[11px] text-slate-500">
                Know What&apos;s Beneath
              </div>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 lg:inline-flex"
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Main Public Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {PUBLIC_NAV_ITEMS.map((item) => renderNavButton(item, isMobile))}

        <div className="my-4 border-t border-slate-200 pt-4">
          {(!collapsed || isMobile) && (
            <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Technical
            </div>
          )}
          {renderNavButton(DEV_NAV_ITEM, isMobile)}
        </div>
      </nav>

      {/* Simple Service Indicator */}
      <div className="border-t border-slate-200 p-3">
        <div
          className={`rounded-xl border border-slate-200 bg-slate-50 p-3 ${
            collapsed && !isMobile ? 'flex justify-center' : ''
          }`}
        >
          {collapsed && !isMobile ? (
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                backendConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              title={backendConnected ? 'Scanning Service Ready' : 'Scanning Service Offline'}
            />
          ) : (
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Scanner Service</span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  backendConnected ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    backendConnected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {backendConnected ? 'Ready' : 'Offline'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`no-print hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-72 shadow-xl">{renderNavContent(true)}</div>
        </div>
      )}
    </>
  );
};
