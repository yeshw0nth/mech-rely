import { useState, type ReactNode } from 'react';
import { AlertOctagon, AlertTriangle, Check, Copy, Info } from 'lucide-react';
import type { TraceStep, ValidationResult } from '../../lib/models/types';
import type { ReferenceModelEntry } from '../../types/domain';
import { MathFormula, traceStringToLatex } from './MathFormula';

export type RightInspectorTab = 'curve' | 'trace' | 'citations';

export function HelpTooltip({ text }: { text: string }) {
  return (
    <span className="relative inline-flex items-center group align-middle">
      <span
        tabIndex={0}
        aria-label={text}
        title={text}
        className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border border-[#94A3B8] text-[9px] font-mono font-bold text-slate-600 cursor-help select-none hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
      >
        ?
      </span>
      <span className="pointer-events-none hidden group-hover:block group-focus-within:block absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 z-40 w-56 rounded border border-[#0F172A] bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-sans font-normal leading-snug text-white whitespace-normal">
        {text}
      </span>
    </span>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  fullWidth = true,
  columns,
}: {
  options: { id: T; label: ReactNode }[];
  value: T;
  onChange: (next: T) => void;
  fullWidth?: boolean;
  columns?: number;
}) {
  const colCount = columns ?? options.length;
  return (
    <div
      className={`bg-[#F0F2F5] border border-[#D1D5DB] rounded-md p-0.5 gap-0.5 ${
        fullWidth ? 'grid' : 'inline-flex flex-wrap'
      }`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer truncate ${
              active
                ? 'bg-white text-[#0F172A] border border-[#D1D5DB] font-semibold'
                : 'text-slate-600 hover:text-[#0F172A] border border-transparent'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function UnitInput({
  label,
  value,
  onChange,
  unit,
  step = 'any',
  min,
  max,
  tooltip,
}: {
  label: ReactNode;
  value: number;
  onChange: (next: number) => void;
  unit: string;
  step?: number | string;
  min?: number;
  max?: number;
  tooltip?: string;
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1">
        <span>{label}</span>
        {tooltip && <HelpTooltip text={tooltip} />}
      </label>
      <div className="flex items-stretch rounded border border-[#D1D5DB] bg-white focus-within:border-[#1D4ED8] focus-within:ring-1 focus-within:ring-[#1D4ED8] overflow-hidden">
        <input
          type="number"
          step={step}
          min={min}
          max={max}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full min-w-0 bg-transparent px-2.5 py-1.5 text-sm font-mono text-[#0F172A] focus:outline-none tabular-nums"
        />
        <span className="inline-flex items-center px-2 bg-[#F0F2F5] border-l border-[#D1D5DB] text-[11px] font-mono text-slate-600 shrink-0 select-none">
          {unit}
        </span>
      </div>
    </div>
  );
}

export interface KpiMetric {
  label: ReactNode;
  value: string;
  subtext: ReactNode;
  statusIndicator?: 'normal' | 'warning' | 'critical';
  tooltip?: string;
}

/** Strict CAD Workbench KPI row — ALL primary KPI values rendered in dark charcoal #0F172A */
export function KpiSummaryRow({ metrics }: { metrics: [KpiMetric, KpiMetric, KpiMetric] }) {
  return (
    <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-4">
      {metrics.map((m, idx) => (
        <div
          key={idx}
          className="bg-white rounded-md border border-[#D1D5DB] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span>{m.label}</span>
              {m.tooltip && <HelpTooltip text={m.tooltip} />}
            </div>
            {m.statusIndicator === 'critical' && (
              <span className="w-2 h-2 rounded-full bg-[#B91C1C]" title="Critical limit breach" />
            )}
            {m.statusIndicator === 'warning' && (
              <span className="w-2 h-2 rounded-full bg-[#B45309]" title="Approaching limit" />
            )}
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums tracking-tight text-[#0F172A]">
            {m.value}
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500">{m.subtext}</div>
        </div>
      ))}
    </div>
  );
}

export function EngineeringSummaryStrip({ text }: { text: ReactNode }) {
  return (
    <div className="no-print bg-white rounded-md border border-[#D1D5DB] px-4 py-2.5 flex items-center gap-2 text-xs text-slate-700">
      <span className="font-mono font-semibold uppercase tracking-wider text-[10px] text-[#1D4ED8] shrink-0">
        Engineering Summary
      </span>
      <span className="text-slate-300">|</span>
      <span className="truncate">{text}</span>
    </div>
  );
}

/** Solid tinted alert slot — renders ONLY when an applicability limit or error is triggered */
export function GuardrailAlertSlot({ validation }: { validation: ValidationResult }) {
  const messages = [...validation.errors, ...validation.warnings];
  if (messages.length === 0) return null;

  return (
    <div className="no-print space-y-2">
      {messages.map((msg) => {
        const isCrit = msg.severity === 'critical';
        const isWarn = msg.severity === 'warning';
        return (
          <div
            key={msg.code}
            className={`rounded-md border px-4 py-3 flex items-start gap-3 ${
              isCrit
                ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D]'
                : isWarn
                ? 'bg-[#FFFBEB] border-[#FCD34D] text-[#78350F]'
                : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]'
            }`}
          >
            {isCrit ? (
              <AlertOctagon className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
            ) : isWarn ? (
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold">{msg.title}</span>
                {msg.metric && (
                  <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white border border-current/25 tabular-nums">
                    {msg.metric}
                  </span>
                )}
              </div>
              <p className="text-xs mt-0.5 opacity-90 leading-relaxed">{msg.detail}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function InspectorTabbedCard({
  activeTab,
  onTabChange,
  curveTabLabel,
  curveSlot,
  traceSteps,
  traceCopyHeader,
  assumptions,
  reference,
  integrityBanner,
}: {
  activeTab: RightInspectorTab;
  onTabChange: (tab: RightInspectorTab) => void;
  curveTabLabel: string;
  curveSlot: ReactNode;
  traceSteps: TraceStep[];
  traceCopyHeader: string;
  assumptions: string[];
  reference: ReferenceModelEntry | null;
  integrityBanner?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const lines = [
      traceCopyHeader,
      ...traceSteps.map(
        (s) =>
          `${s.stepNumber}. ${s.label}: ${s.formulaSymbolic} -> ${s.formulaSubstituted} = ${s.resultFormatted} ${s.unit}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print">
        <SegmentedControl
          value={activeTab}
          onChange={onTabChange}
          options={[
            { id: 'curve', label: curveTabLabel },
            { id: 'trace', label: 'Calculation Sheet' },
            { id: 'citations', label: 'Assumptions & Citation' },
          ]}
        />
      </div>

      {/* Operating Curve / Factor Breakdown stays mounted & visible during print */}
      <div
        className={`bg-white rounded-md border border-[#D1D5DB] p-6 ${
          activeTab === 'curve' ? 'block' : 'hidden print:block'
        }`}
      >
        {curveSlot}
      </div>

      {/* Calculation Sheet (KaTeX rendered, zero raw underscores) */}
      {activeTab === 'trace' && (
        <div className="no-print bg-white rounded-md border border-[#D1D5DB] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#D1D5DB]">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">Calculation Sheet</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Step-by-step substituted engineering formulas for hand-calculator verification
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[#F0F2F5] hover:bg-[#E2E6EC] text-[#0F172A] border border-[#D1D5DB] cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Copied' : 'Copy Sheet'}
            </button>
          </div>

          {traceSteps.length === 0 ? (
            <div className="text-xs text-[#B91C1C] font-medium">
              Enter valid positive parameters to generate the calculation sheet.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E6EC]">
              {traceSteps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-[#F0F2F5] border border-[#D1D5DB] text-[#0F172A] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                        {step.stepNumber}
                      </span>
                      <span className="text-xs font-semibold text-[#0F172A]">
                        <MathFormula tex={traceStringToLatex(step.label)} inline />
                      </span>
                    </div>
                    <div className="pl-7 text-xs space-y-1 overflow-x-auto">
                      <div className="text-slate-600">
                        <MathFormula tex={traceStringToLatex(step.formulaSymbolic)} inline />
                      </div>
                      <div className="text-[#0F172A]">
                        <MathFormula tex={traceStringToLatex(step.formulaSubstituted)} inline />
                      </div>
                    </div>
                  </div>
                  <div className="pl-7 sm:pl-0 sm:text-right shrink-0">
                    <div className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                      {step.resultFormatted}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">{step.unit}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Assumptions & Citation */}
      {activeTab === 'citations' && (
        <div className="no-print bg-white rounded-md border border-[#D1D5DB] p-6 space-y-5">
          {integrityBanner && (
            <div className="rounded border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-xs text-[#1E3A8A] leading-relaxed">
              <strong className="font-semibold">Engineering Integrity Note:</strong>{' '}
              {integrityBanner}
            </div>
          )}

          {reference && (
            <div className="rounded bg-[#F0F2F5] border border-[#D1D5DB] p-4 space-y-2">
              <div className="text-xs font-semibold text-[#0F172A]">
                {reference.standardTitle}
              </div>
              <div className="text-xs text-slate-600">
                {reference.chapter} · {reference.section}
              </div>
              <div className="pt-1 text-sm text-[#0F172A]">
                <MathFormula tex={reference.equationLatex} inline={false} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Assumptions
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 leading-relaxed list-disc pl-4">
                {(reference?.assumptions ?? assumptions).map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Applicability Limits &amp; [VERIFY] Notes
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 leading-relaxed list-disc pl-4">
                {(reference?.limits ?? []).map((l, i) => (
                  <li
                    key={i}
                    className={l.includes('[VERIFY]') ? 'text-[#B45309] font-medium' : undefined}
                  >
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
