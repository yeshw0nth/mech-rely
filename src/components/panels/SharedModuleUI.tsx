import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Printer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TraceStep, ValidationResult } from '../../lib/models/types';

export function GuardrailBanner({ validation }: { validation: ValidationResult }) {
  const allMessages = [...validation.errors, ...validation.warnings];

  if (allMessages.length === 0) {
    return (
      <div className="no-print rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-900">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        All NSWC-11 Domain &amp; Engineering Guardrails Passed
      </div>
    );
  }

  return (
    <div className="no-print space-y-2">
      {allMessages.map((msg) => {
        const isCrit = msg.severity === 'critical';
        const isWarn = msg.severity === 'warning';
        return (
          <div
            key={msg.code}
            className={`rounded-xl border px-4 py-3 flex items-start gap-3 shadow-2xs ${
              isCrit
                ? 'bg-red-50 border-red-300 text-red-900'
                : isWarn
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            {isCrit ? (
              <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            ) : isWarn ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold">{msg.title}</span>
                {msg.metric && (
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded border bg-white/80 tabular-nums">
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

export interface FactorChartDatum {
  name: string;
  value: number;
}

export function FactorContributionChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle: string;
  data: FactorChartDatum[];
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
      <div>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
            <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
            <Tooltip
              formatter={(value: number) => [`${Number(value).toFixed(4)}×`, 'Multiplier']}
              contentStyle={{
                fontSize: '12px',
                borderRadius: '8px',
                borderColor: '#CBD5E1',
              }}
            />
            <ReferenceLine y={1} stroke="#64748B" strokeDasharray="4 4" />
            <Bar dataKey="value" radius={[5, 5, 0, 0]} isAnimationActive={false}>
              {data.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={
                    entry.value > 2.0
                      ? '#DC2626'
                      : entry.value > 1.0
                      ? '#D97706'
                      : '#2563EB'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function GlassBoxTraceCard({
  title,
  steps,
  copyHeader,
}: {
  title: string;
  steps: TraceStep[];
  copyHeader: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const lines = [
      copyHeader,
      ...steps.map(
        (s) =>
          `${s.stepNumber}. ${s.label}: ${s.formulaSymbolic} -> ${s.formulaSubstituted} = ${s.resultFormatted} ${s.unit}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="no-print bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">
            Exact symbolic equations &amp; substituted numbers for calculator verification
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy Trace'}
        </button>
      </div>

      {steps.length === 0 ? (
        <div className="p-4 text-xs text-red-600 font-medium">
          Enter valid positive parameters to generate the glass-box trace.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {steps.map((step) => (
            <div
              key={step.stepNumber}
              className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                    {step.stepNumber}
                  </span>
                  <span className="text-xs font-bold text-slate-900">{step.label}</span>
                  {step.referenceNote && (
                    <span className="text-[11px] text-slate-400 hidden md:inline truncate">
                      · {step.referenceNote}
                    </span>
                  )}
                </div>
                <div className="pl-7 font-mono text-xs text-slate-600 space-y-0.5">
                  <div className="text-slate-500">{step.formulaSymbolic}</div>
                  <div className="text-slate-900 break-all">{step.formulaSubstituted}</div>
                </div>
              </div>
              <div className="pl-7 sm:pl-0 sm:text-right shrink-0">
                <div className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                  {step.resultFormatted}
                </div>
                <div className="font-mono text-[11px] text-slate-500">{step.unit}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SaveAndPrintActions({
  onSave,
  onPrint,
}: {
  onSave: () => void;
  onPrint: () => void;
}) {
  const [saved, setSaved] = useState(false);

  return (
    <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
      <button
        type="button"
        onClick={() => {
          onSave();
          setSaved(true);
          setTimeout(() => setSaved(false), 1600);
        }}
        className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold py-2.5 px-3 rounded-lg shadow-xs transition-colors cursor-pointer"
      >
        {saved ? <Check className="w-4 h-4 text-emerald-400" /> : <BookmarkPlus className="w-4 h-4" />}
        {saved ? 'Saved Snapshot' : 'Save Snapshot'}
      </button>
      <button
        type="button"
        onClick={onPrint}
        className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold py-2.5 px-3 rounded-lg shadow-xs transition-colors cursor-pointer"
      >
        <Printer className="w-4 h-4" />
        Print / Save PDF Report
      </button>
    </div>
  );
}
