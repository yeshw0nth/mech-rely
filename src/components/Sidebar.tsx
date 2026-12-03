import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Database,
  X,
} from 'lucide-react';
import type { NavTab } from '../types/domain';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const RAIL_ITEMS: { id: Exclude<NavTab, 'history'>; label: string; icon: typeof Calculator }[] = [
  { id: 'calculator', label: 'Workbench', icon: Calculator },
  { id: 'catalogue', label: 'Component Catalogue', icon: Database },
  { id: 'references', label: 'Reference Library', icon: BookOpen },
  { id: 'benchmarks', label: 'Benchmarks', icon: CheckCircle2 },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="no-print fixed inset-0 bg-[#0F172A]/25 z-30 lg:hidden"
        />
      )}

      {/* Desktop: fixed 56px slim icon rail (#F8F9FA); Mobile: slide-in rail */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-56 lg:w-14 shrink-0 bg-[#F8F9FA] border-r border-[#D1D5DB] flex flex-col justify-between transition-transform duration-150 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Monogram */}
          <div className="h-[52px] border-b border-[#D1D5DB] flex items-center justify-between lg:justify-center px-3 lg:px-0">
            <div
              className="w-8 h-8 rounded bg-[#0F172A] text-white flex items-center justify-center font-mono text-[11px] font-bold tracking-tighter select-none"
              title="MECH-RELY · ISO 281 & NSWC-11 Workbench"
            >
              MR
            </div>
            <span className="lg:hidden font-semibold text-sm text-[#0F172A]">MECH-RELY</span>
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded text-slate-500 hover:bg-[#E5E7EB] cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4 Primary Nav Icons with instant hover tooltips */}
          <nav className="p-2 space-y-1">
            {RAIL_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <div key={item.id} className="relative group">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseMobile();
                    }}
                    aria-label={item.label}
                    className={`w-full lg:w-10 lg:h-10 mx-auto flex items-center lg:justify-center gap-3 px-3 lg:px-0 py-2 rounded transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#1D4ED8] border border-[#D1D5DB]'
                        : 'text-slate-600 hover:bg-[#E5E7EB]/70 hover:text-[#0F172A] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="lg:hidden text-xs font-medium">{item.label}</span>
                  </button>

                  {/* Desktop instant hover tooltip */}
                  <span className="pointer-events-none hidden lg:group-hover:block absolute left-full top-1/2 -translate-y-1/2 ml-2 z-50 whitespace-nowrap rounded border border-[#0F172A] bg-[#0F172A] px-2 py-1 text-[11px] font-medium text-white">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Local Offline Status Indicator */}
        <div className="relative group p-2 border-t border-[#D1D5DB] flex items-center justify-center lg:flex-col gap-1.5">
          <div className="flex items-center lg:flex-col gap-1.5 cursor-default py-1">
            <span className="w-2 h-2 rounded-full bg-[#15803D]" />
            <span className="text-[10px] font-mono text-slate-600">Local</span>
          </div>
          <span className="pointer-events-none hidden lg:group-hover:block absolute left-full bottom-2 ml-2 z-50 whitespace-nowrap rounded border border-[#0F172A] bg-[#0F172A] px-2.5 py-1 text-[11px] font-medium text-white">
            Offline Deterministic Solver · Zero Cloud
          </span>
        </div>
      </aside>
    </>
  );
}
