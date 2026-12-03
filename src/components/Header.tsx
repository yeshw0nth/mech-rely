import { History, Menu, Printer } from 'lucide-react';
import type { UnitSystem } from '../lib/units';
import type { ActiveModelDomain, NavTab } from '../types/domain';

interface HeaderProps {
  activeTab: NavTab;
  activeDomain: ActiveModelDomain;
  modelVersion: string;
  unitSystem: UnitSystem;
  historyCount: number;
  onOpenMobile: () => void;
  onSelectDomain: (domain: ActiveModelDomain) => void;
  onChangeUnitSystem: (next: UnitSystem) => void;
  onOpenHistoryDrawer: () => void;
  onPrint: () => void;
}

const DOMAIN_OPTIONS: { id: ActiveModelDomain; label: string }[] = [
  { id: 'bearing', label: 'Bearings' },
  { id: 'spring', label: 'Springs' },
  { id: 'seal', label: 'Seals' },
  { id: 'gear', label: 'Gears' },
  { id: 'fastener', label: 'Fasteners' },
  { id: 'shaft', label: 'Shafts' },
];

export function Header({
  activeTab,
  activeDomain,
  modelVersion,
  unitSystem,
  historyCount,
  onOpenMobile,
  onSelectDomain,
  onChangeUnitSystem,
  onOpenHistoryDrawer,
  onPrint,
}: HeaderProps) {
  return (
    <header className="no-print h-[52px] shrink-0 bg-white border-b border-[#D1D5DB] px-3 sm:px-4 flex items-center justify-between gap-3">
      {/* Left: Mobile button + 6-Module Horizontal Segmented Switcher */}
      <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-1.5 rounded text-slate-600 hover:bg-[#F4F5F7] border border-[#D1D5DB] cursor-pointer shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div
          className="inline-flex items-center bg-[#F4F5F7] border border-[#D1D5DB] rounded p-0.5 gap-0.5 shrink-0"
          role="tablist"
          aria-label="Prediction module"
        >
          {DOMAIN_OPTIONS.map((opt) => {
            const isSelected = activeTab === 'calculator' && activeDomain === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectDomain(opt.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-white text-[#0F172A] border border-[#D1D5DB] font-semibold'
                    : 'text-slate-600 hover:text-[#0F172A] border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <span className="hidden xl:inline-block text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
          v{modelVersion}
        </span>
      </div>

      {/* Right: Compact SI/Imp Unit Toggle, History Drawer Trigger, Calm Neutral Export PDF */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="inline-flex items-center bg-[#F4F5F7] border border-[#D1D5DB] rounded p-0.5"
          role="group"
          aria-label="Unit system"
        >
          <button
            type="button"
            onClick={() => onChangeUnitSystem('si')}
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium cursor-pointer transition-colors ${
              unitSystem === 'si'
                ? 'bg-white text-[#0F172A] border border-[#D1D5DB] font-semibold'
                : 'text-slate-600 hover:text-[#0F172A] border border-transparent'
            }`}
          >
            SI
          </button>
          <button
            type="button"
            onClick={() => onChangeUnitSystem('imperial')}
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium cursor-pointer transition-colors ${
              unitSystem === 'imperial'
                ? 'bg-white text-[#0F172A] border border-[#D1D5DB] font-semibold'
                : 'text-slate-600 hover:text-[#0F172A] border border-transparent'
            }`}
          >
            Imp
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenHistoryDrawer}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F4F5F7] text-[#0F172A] text-xs font-medium cursor-pointer transition-colors"
        >
          <History className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden sm:inline">History</span>
          <span className="font-mono text-[11px] text-slate-600 tabular-nums">
            ({historyCount})
          </span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F4F5F7] text-[#0F172A] text-xs font-medium cursor-pointer transition-colors"
        >
          <Printer className="w-3.5 h-3.5 text-slate-600" />
          <span className="hidden sm:inline">Export PDF</span>
        </button>
      </div>
    </header>
  );
}
