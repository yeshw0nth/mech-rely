import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Cog,
  Database,
  History,
  X,
} from 'lucide-react';
import type { NavTab } from '../types/domain';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  historyCount: number;
}

interface NavItemConfig {
  id: NavTab;
  label: string;
  subtitle: string;
  icon: typeof Calculator;
  group: 'workspace' | 'verification';
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'calculator',
    label: 'Calculator',
    subtitle: 'Bearings, Springs, Seals & Gears',
    icon: Calculator,
    group: 'workspace',
  },
  {
    id: 'catalogue',
    label: 'Component Catalogue',
    subtitle: 'SKF Bearings, Springs, Seals, Gears',
    icon: Database,
    group: 'workspace',
  },
  {
    id: 'references',
    label: 'Reference Library',
    subtitle: 'NSWC-11 Equations & Limits',
    icon: BookOpen,
    group: 'verification',
  },
  {
    id: 'benchmarks',
    label: 'Benchmarks',
    subtitle: 'Hand-Calc Audit & Parity',
    icon: CheckCircle2,
    group: 'verification',
  },
  {
    id: 'history',
    label: 'History',
    subtitle: 'Saved Offline Runs',
    icon: History,
    group: 'verification',
  },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  historyCount,
}: SidebarProps) {
  const workspaceItems = NAV_ITEMS.filter((i) => i.group === 'workspace');
  const verificationItems = NAV_ITEMS.filter((i) => i.group === 'verification');

  const renderButton = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectTab(item.id);
          onCloseMobile();
        }}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer ${
          isActive
            ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs'
            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
        }`}
      >
        <Icon
          className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate">{item.label}</span>
            {item.id === 'history' && historyCount > 0 && (
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 tabular-nums">
                {historyCount}
              </span>
            )}
          </div>
          <div className="text-[11px] opacity-75 font-normal truncate">{item.subtitle}</div>
        </div>
      </button>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="no-print fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] z-30 lg:hidden"
        />
      )}

      <aside
        className={`no-print fixed top-0 left-0 z-40 h-screen w-68 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Cog className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 tracking-tight leading-tight flex items-center gap-1.5">
                MECH-RELY
                <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  Lite
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                ISO 281 + NSWC-11 Suite
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Engineering Workspace
          </div>
          {workspaceItems.map(renderButton)}

          <div className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Audit & Traceability
          </div>
          {verificationItems.map(renderButton)}
        </nav>

        <div className="p-3.5 border-t border-slate-200 bg-slate-50/80">
          <div className="text-[11px] font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            Standards & Offline Mode
          </div>
          <div className="flex flex-wrap gap-1">
            <span className="px-2 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded text-slate-600">
              ISO 281:2007
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded text-slate-600">
              NSWC-11
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-50 border border-emerald-200 rounded text-emerald-700">
              100% Local
            </span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 leading-snug">
            Zero-backend client-side solver. All trace steps verified against MATH_SPEC.md.
          </div>
        </div>
      </aside>
    </>
  );
}
