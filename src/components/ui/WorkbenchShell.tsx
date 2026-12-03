import { useEffect, useState, type ReactNode } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  Maximize2,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import type { TraceStep, ValidationResult } from '../../lib/models/types';
import type { ReferenceModelEntry } from '../../types/domain';
import { Viewport3D, type Viewport3DSpec } from '../viewer3d/Viewport3D';
import { MathFormula, traceStringToLatex } from './MathFormula';
import { HelpTooltip, type KpiMetric, type RightInspectorTab } from './Primitives';

export function InspectorAccordion({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded border border-[#D1D5DB] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 bg-[#F9FAFB] hover:bg-[#F3F4F6] flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          )}
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 truncate">
            {title}
          </span>
        </div>
        {!open && summary && (
          <span className="text-[10.5px] font-mono text-slate-500 truncate max-w-[165px]">
            {summary}
          </span>
        )}
      </button>
      {open && <div className="p-3 border-t border-[#D1D5DB] space-y-3">{children}</div>}
    </div>
  );
}

interface WorkbenchShellProps {
  /** Sticky preset selector <select> + optional quick header */
  presetSelectSlot: ReactNode;
  onBrowseCatalogue: () => void;
  accordionsSlot: ReactNode;
  onReset: () => void;
  onSaveRun: () => void;

  /** Unified Telemetry Strip */
  metrics: [KpiMetric, KpiMetric, KpiMetric];
  engineeringSummary: ReactNode;
  validation: ValidationResult;

  /** Pinned Live 2D/3D Viewport */
  componentTitle: string;
  spec3D: Viewport3DSpec;
  schematic2DSvg: ReactNode;

  /** Analysis Deck */
  curveTabLabel: string;
  curveSlot: ReactNode;
  traceSteps: TraceStep[];
  traceCopyHeader: string;
  assumptions: string[];
  reference: ReferenceModelEntry | null;
  integrityBanner?: ReactNode;
}

export function WorkbenchShell({
  presetSelectSlot,
  onBrowseCatalogue,
  accordionsSlot,
  onReset,
  onSaveRun,
  metrics,
  engineeringSummary,
  validation,
  componentTitle,
  spec3D,
  schematic2DSvg,
  curveTabLabel,
  curveSlot,
  traceSteps,
  traceCopyHeader,
  assumptions,
  reference,
  integrityBanner,
}: WorkbenchShellProps) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('3d');
  const [cutaway, setCutaway] = useState(false);
  const [resetCamSignal, setResetCamSignal] = useState(0);
  const [deckTab, setDeckTab] = useState<RightInspectorTab>('curve');
  const [copied, setCopied] = useState(false);
  const [focusOverlay, setFocusOverlay] = useState<'viewport' | 'deck' | null>(null);
  const [showAlertsDetail, setShowAlertsDetail] = useState(false);

  // Close Focus Overlay cleanly on Escape
  useEffect(() => {
    if (!focusOverlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusOverlay(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusOverlay]);

  const messages = [...validation.errors, ...validation.warnings];
  const criticalCount = messages.filter((m) => m.severity === 'critical').length;
  const warningCount = messages.filter((m) => m.severity === 'warning').length;

  const handleCopySheet = async () => {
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
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const renderDeckBody = () => {
    if (deckTab === 'curve') {
      return <div className="print:block">{curveSlot}</div>;
    }
    if (deckTab === 'trace') {
      return (
        <div className="space-y-3">
          {traceSteps.length === 0 ? (
            <div className="text-xs text-[#B91C1C] font-medium">
              Enter valid positive parameters to generate the calculation sheet.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {traceSteps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-[#F3F4F6] border border-[#D1D5DB] text-[#0F172A] font-mono text-[10.5px] font-semibold flex items-center justify-center shrink-0">
                        {step.stepNumber}
                      </span>
                      <span className="text-xs font-semibold text-[#0F172A]">
                        <MathFormula tex={traceStringToLatex(step.label)} inline />
                      </span>
                    </div>
                    <div className="pl-7 text-xs space-y-0.5 overflow-x-auto">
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
                    <div className="font-mono text-[10.5px] text-slate-500">{step.unit}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {integrityBanner && (
          <div className="rounded border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs text-[#1E3A8A] leading-relaxed">
            <strong className="font-semibold">Engineering Integrity Note:</strong>{' '}
            {integrityBanner}
          </div>
        )}
        {reference && (
          <div className="rounded bg-[#F4F5F7] border border-[#D1D5DB] p-3.5 space-y-1.5">
            <div className="text-xs font-semibold text-[#0F172A]">{reference.standardTitle}</div>
            <div className="text-xs text-slate-600">
              {reference.chapter} · {reference.section}
            </div>
            <div className="pt-1 text-sm text-[#0F172A]">
              <MathFormula tex={reference.equationLatex} inline={false} />
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Assumptions
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc pl-4">
              {(reference?.assumptions ?? assumptions).map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Applicability Limits &amp; [VERIFY] Notes
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc pl-4">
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
    );
  };

  return (
    <div className="flex flex-col lg:flex-row lg:h-full lg:overflow-hidden print-shell-reset">
      {/* LEFT PANE: Parameters Inspector (352px fixed desktop width, independent scroll) */}
      <aside className="no-print w-full lg:w-[352px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#D1D5DB] flex flex-col lg:h-full lg:overflow-hidden">
        {/* Sticky Sub-header */}
        <div className="px-3.5 py-2.5 border-b border-[#D1D5DB] bg-[#F9FAFB] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Active Preset
            </span>
            <button
              type="button"
              onClick={onBrowseCatalogue}
              className="text-[11px] font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Browse Catalogue →
            </button>
          </div>
          {presetSelectSlot}
        </div>

        {/* Independent Scroll Accordions */}
        <div className="flex-1 lg:overflow-y-auto p-3 space-y-2.5">{accordionsSlot}</div>

        {/* Sticky Footer */}
        <div className="px-3.5 py-2.5 border-t border-[#D1D5DB] bg-[#F9FAFB] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#0F172A] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => {
              onSaveRun();
              setSavedNotice(true);
              window.setTimeout(() => setSavedNotice(false), 1600);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            {savedNotice ? 'Saved to History' : 'Save Run'}
          </button>
        </div>
      </aside>

      {/* RIGHT PANE: Pinned Live Engineering Stage */}
      <section className="flex-1 min-w-0 flex flex-col lg:h-full lg:overflow-hidden bg-[#F4F5F7] p-3 gap-3 print-scroll-reset">
        {/* TOP UNIFIED TELEMETRY STRIP */}
        <div className="no-print bg-white rounded-md border border-[#D1D5DB] shrink-0 overflow-hidden">
          {/* Upper Row: 3 KPIs separated by 1px vertical hairlines */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#D1D5DB]">
            {metrics.map((m, i) => (
              <div key={i} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                    <span>{m.label}</span>
                    {m.tooltip && <HelpTooltip text={m.tooltip} />}
                  </div>
                  {m.statusIndicator === 'critical' && (
                    <span className="w-2 h-2 rounded-full bg-[#B91C1C]" title="Critical breach" />
                  )}
                  {m.statusIndicator === 'warning' && (
                    <span className="w-2 h-2 rounded-full bg-[#B45309]" title="Warning limit" />
                  )}
                </div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums tracking-tight text-[#0F172A]">
                  {m.value}
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-slate-500">{m.subtext}</div>
              </div>
            ))}
          </div>

          {/* Lower Row: Full-wrapping Engineering Summary + Inline Guardrail Pill(s) */}
          <div className="bg-[#F9FAFB] border-t border-[#D1D5DB] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <span className="font-mono font-semibold uppercase tracking-wider text-[10px] text-[#1D4ED8] shrink-0 pt-0.5">
                Engineering Summary
              </span>
              <span className="text-slate-300 shrink-0">|</span>
              <p className="leading-snug whitespace-normal break-words">{engineeringSummary}</p>
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAlertsDetail((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border font-mono text-[11px] font-semibold cursor-pointer shrink-0 ${
                  criticalCount > 0
                    ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]'
                    : 'bg-[#FFFBEB] border-[#FCD34D] text-[#B45309]'
                }`}
              >
                {criticalCount > 0 ? (
                  <AlertOctagon className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                <span>
                  {criticalCount > 0 ? `${criticalCount} Critical` : ''}
                  {criticalCount > 0 && warningCount > 0 ? ' · ' : ''}
                  {warningCount > 0 ? `${warningCount} Warning` : ''}
                </span>
              </button>
            )}
          </div>

          {showAlertsDetail && messages.length > 0 && (
            <div className="border-t border-[#D1D5DB] bg-white px-4 py-2.5 space-y-1.5">
              {messages.map((msg) => (
                <div
                  key={msg.code}
                  className={`rounded border px-3 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                    msg.severity === 'critical'
                      ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D]'
                      : 'bg-[#FFFBEB] border-[#FCD34D] text-[#78350F]'
                  }`}
                >
                  <div>
                    <strong className="font-semibold">{msg.title}:</strong> {msg.detail}
                  </div>
                  {msg.metric && (
                    <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-white border border-current/25">
                      {msg.metric}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* MAIN DUAL SPLIT (5/12 Live Viewport | 7/12 Analysis Deck) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 print-scroll-reset">
          {/* LEFT (col-span-5): Live 2D/3D Viewport */}
          <div className="lg:col-span-5 flex flex-col min-h-[280px] lg:min-h-0 bg-white rounded-md border border-[#D1D5DB] overflow-hidden print-avoid-break">
            <div className="no-print h-10 px-3 border-b border-[#D1D5DB] flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-semibold text-[#0F172A] truncate">
                {componentTitle}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <div className="inline-flex items-center rounded border border-[#D1D5DB] bg-[#F4F5F7] p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('2d')}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium cursor-pointer ${
                      viewMode === '2d'
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    2D
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium cursor-pointer ${
                      viewMode === '3d'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    3D
                  </button>
                </div>

                {viewMode === '3d' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCutaway((v) => !v)}
                      title="Toggle section cutaway"
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono font-medium cursor-pointer ${
                        cutaway
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'bg-white text-[#0F172A] border-[#D1D5DB] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      <span className="hidden xl:inline">Cutaway</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetCamSignal((n) => n + 1)}
                      title="Reset 3D camera"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#0F172A] text-[10px] font-mono font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span className="hidden xl:inline">Reset</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setFocusOverlay('viewport')}
                  title="Expand viewport fullscreen"
                  className="p-1 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-slate-700 cursor-pointer"
                  aria-label="Expand viewport"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 p-2 bg-[#F3F4F6] flex items-center justify-center">
              {viewMode === '3d' && focusOverlay !== 'viewport' && (
                <div className="w-full h-full print:hidden">
                  <Viewport3D
                    spec={spec3D}
                    cutaway={cutaway}
                    resetSignal={resetCamSignal}
                    className="w-full h-full min-h-[230px]"
                  />
                </div>
              )}

              {viewMode === '3d' && focusOverlay === 'viewport' && (
                <div className="print:hidden text-xs font-mono text-slate-500">
                  Viewport expanded in Focus Mode
                </div>
              )}

              {/* 2D SVG: shown when 2D selected OR during @media print */}
              <div
                className={`w-full h-full flex items-center justify-center p-2 ${
                  viewMode === '3d' ? 'hidden print:flex' : 'flex'
                }`}
              >
                {schematic2DSvg}
              </div>
            </div>
          </div>

          {/* RIGHT (col-span-7): Analysis Deck with independent inner scroll */}
          <div className="lg:col-span-7 flex flex-col min-h-[320px] lg:min-h-0 bg-white rounded-md border border-[#D1D5DB] overflow-hidden print-scroll-reset">
            <div className="no-print h-10 px-3 border-b border-[#D1D5DB] flex items-center justify-between gap-2 shrink-0">
              <div className="inline-flex items-center bg-[#F4F5F7] border border-[#D1D5DB] rounded p-0.5 gap-0.5 overflow-x-auto">
                {(
                  [
                    { id: 'curve', label: curveTabLabel },
                    { id: 'trace', label: 'Calculation Sheet' },
                    { id: 'citations', label: 'Assumptions & Citation' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDeckTab(t.id)}
                    className={`px-2.5 py-0.5 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      deckTab === t.id
                        ? 'bg-white text-[#0F172A] border border-[#D1D5DB] font-semibold'
                        : 'text-slate-600 hover:text-[#0F172A] border border-transparent'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {deckTab === 'trace' && (
                  <button
                    type="button"
                    onClick={handleCopySheet}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[10px] font-mono font-medium text-[#0F172A] cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3 h-3 text-[#15803D]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFocusOverlay('deck')}
                  title="Expand analysis deck fullscreen"
                  className="p-1 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-slate-700 cursor-pointer"
                  aria-label="Expand analysis deck"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 lg:overflow-y-auto p-4 print-scroll-reset">
              <div className={deckTab === 'curve' ? 'block' : 'hidden print:block'}>
                {curveSlot}
              </div>
              {deckTab !== 'curve' && <div className="no-print">{renderDeckBody()}</div>}
            </div>
          </div>
        </div>
      </section>

      {/* FOCUS MODAL OVERLAY (~90% Screen for Projector / Viva Presentations) */}
      {focusOverlay && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#0F172A]/45 flex items-center justify-center p-4"
          onClick={() => setFocusOverlay(null)}
        >
          <div
            className="w-[92vw] h-[88vh] bg-white rounded-md border border-[#D1D5DB] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-11 px-4 border-b border-[#D1D5DB] bg-[#F9FAFB] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-[#0F172A] truncate">
                  {focusOverlay === 'viewport'
                    ? `${componentTitle} — Focus Viewport`
                    : `${componentTitle} — ${
                        deckTab === 'curve'
                          ? curveTabLabel
                          : deckTab === 'trace'
                          ? 'Calculation Sheet'
                          : 'Assumptions & Citation'
                      }`}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {focusOverlay === 'viewport' && (
                  <>
                    <div className="inline-flex items-center rounded border border-[#D1D5DB] bg-white p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => setViewMode('2d')}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium cursor-pointer ${
                          viewMode === '2d' ? 'bg-[#0F172A] text-white' : 'text-slate-600'
                        }`}
                      >
                        2D
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('3d')}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium cursor-pointer ${
                          viewMode === '3d' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600'
                        }`}
                      >
                        3D
                      </button>
                    </div>
                    {viewMode === '3d' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCutaway((v) => !v)}
                          className={`px-2.5 py-1 rounded border text-xs font-mono cursor-pointer ${
                            cutaway
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : 'bg-white border-[#D1D5DB] text-[#0F172A]'
                          }`}
                        >
                          Cutaway
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetCamSignal((n) => n + 1)}
                          className="px-2.5 py-1 rounded border border-[#D1D5DB] bg-white text-xs font-mono text-[#0F172A] cursor-pointer"
                        >
                          Reset View
                        </button>
                      </>
                    )}
                  </>
                )}
                {focusOverlay === 'deck' && (
                  <div className="inline-flex items-center bg-white border border-[#D1D5DB] rounded p-0.5 gap-0.5">
                    {(
                      [
                        { id: 'curve', label: curveTabLabel },
                        { id: 'trace', label: 'Calculation Sheet' },
                        { id: 'citations', label: 'Assumptions & Citation' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDeckTab(t.id)}
                        className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                          deckTab === t.id
                            ? 'bg-[#0F172A] text-white'
                            : 'text-slate-600 hover:text-[#0F172A]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setFocusOverlay(null)}
                  className="p-1.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-slate-700 cursor-pointer"
                  aria-label="Close overlay"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#F3F4F6]">
              {focusOverlay === 'viewport' ? (
                viewMode === '3d' ? (
                  <Viewport3D
                    spec={spec3D}
                    cutaway={cutaway}
                    resetSignal={resetCamSignal}
                    className="w-full h-full min-h-[380px]"
                  />
                ) : (
                  <div className="w-full h-full bg-white rounded border border-[#D1D5DB] flex items-center justify-center p-8">
                    {schematic2DSvg}
                  </div>
                )
              ) : (
                <div className="bg-white rounded border border-[#D1D5DB] p-6 min-h-full">
                  {renderDeckBody()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
