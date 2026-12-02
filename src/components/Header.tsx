import { Menu, Printer, WifiOff } from 'lucide-react';
import type { NavTab } from '../types/domain';

interface HeaderProps {
  activeTab: NavTab;
  activeBearingLabel: string;
  onOpenMobile: () => void;
}

const TAB_TITLES: Record<NavTab, { title: string; badge: string }> = {
  calculator: {
    title: 'ISO 281:2007 Bearing Life Predictor',
    badge: 'Flagship Module',
  },
  catalogue: {
    title: 'Component Catalogue',
    badge: 'SKF + NSWC-11',
  },
  references: {
    title: 'Reference Library',
    badge: 'MATH_SPEC.md',
  },
  benchmarks: {
    title: 'Verification Benchmarks',
    badge: 'Hand-Calc Audit',
  },
  history: {
    title: 'Calculation History',
    badge: 'Local Storage',
  },
};

export function Header({ activeTab, activeBearingLabel, onOpenMobile }: HeaderProps) {
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="no-print sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-blue-600 font-semibold">
              {meta.badge}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 hidden sm:inline-block" />
            <span className="text-[11px] font-mono text-slate-500 hidden sm:inline truncate">
              Active Bearing: {activeBearingLabel}
            </span>
          </div>
          <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div
          title="100% client-side execution — works offline with zero backend calls"
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Ready</span>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-lg shadow-xs transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span className="hidden sm:inline">Print Report</span>
        </button>
      </div>
    </header>
  );
}
