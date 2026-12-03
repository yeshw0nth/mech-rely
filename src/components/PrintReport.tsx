import type { TraceStep, ValidationResult } from '../lib/models/types';
import type { ReferenceModelEntry } from '../types/domain';
import { MathFormula, RichStepLabel, traceStringToLatex } from './ui/MathFormula';

export interface PrintReportRow {
  parameter: string;
  symbol: string;
  value: string;
  unit: string;
}

export interface PrintReportData {
  moduleTitle: string;
  modelVersion: string;
  componentName: string;
  componentSpecs: PrintReportRow[];
  inputs: PrintReportRow[];
  outputs: PrintReportRow[];
  traceSteps: TraceStep[];
  assumptions: string[];
  validation: ValidationResult;
  reference: ReferenceModelEntry | null;
}

export function PrintReportHeader({ data }: { data: PrintReportData }) {
  return (
    <section className="print-only space-y-4 mb-5 text-slate-900">
      {/* College / Project Header Block */}
      <div className="border-b-2 border-slate-900 pb-3 flex items-start justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-slate-600">
            Department of Mechanical Engineering · Reliability Verification Sheet
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-0.5">
            MECH-RELY — Mechanical Reliability Engineering Report
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            {data.moduleTitle} · Model v{data.modelVersion} · Offline Deterministic Solver
          </p>
        </div>
        <div className="text-right font-mono text-[10px] text-slate-700 shrink-0">
          <div>Generated: {new Date().toLocaleString()}</div>
          <div className="font-bold text-slate-900 mt-0.5">
            Component: {data.componentName}
          </div>
          {data.reference && <div>Ref ID: {data.reference.id}</div>}
        </div>
      </div>

      {/* Component Specs + Inputs & Units */}
      <div className="grid grid-cols-2 gap-4 print-avoid-break">
        <div className="border border-slate-300 rounded p-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
            1. Component Specifications
          </h2>
          <table className="w-full text-[11px] border-collapse">
            <tbody>
              {data.componentSpecs.map((row) => (
                <tr key={row.parameter} className="border-b border-slate-100 last:border-0">
                  <td className="py-1 text-slate-600">{row.parameter}</td>
                  <td className="py-1 font-mono text-slate-500">{row.symbol}</td>
                  <td className="py-1 font-mono font-semibold text-right tabular-nums">
                    {row.value} {row.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-slate-300 rounded p-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
            2. Operating Inputs &amp; Units
          </h2>
          <table className="w-full text-[11px] border-collapse">
            <tbody>
              {data.inputs.map((row) => (
                <tr key={row.parameter} className="border-b border-slate-100 last:border-0">
                  <td className="py-1 text-slate-600">{row.parameter}</td>
                  <td className="py-1 font-mono text-slate-500">{row.symbol}</td>
                  <td className="py-1 font-mono font-semibold text-right tabular-nums">
                    {row.value} {row.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Computed Results Summary */}
      <div className="border border-slate-300 rounded p-3 print-avoid-break">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
          3. Computed Reliability Summary &amp; Guardrail Status
        </h2>
        <div className="grid grid-cols-4 gap-2">
          {data.outputs.map((out) => (
            <div key={out.parameter} className="bg-slate-50 border border-slate-200 rounded p-2">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                {out.parameter}
              </div>
              <div className="font-mono text-sm font-bold text-slate-900 mt-0.5 tabular-nums">
                {out.value}
              </div>
              <div className="font-mono text-[10px] text-slate-500">{out.unit}</div>
            </div>
          ))}
        </div>
        {data.validation.warnings.length > 0 && (
          <div className="mt-2 pt-2 border-t border-slate-200 text-[10px] text-amber-900 space-y-0.5">
            {data.validation.warnings.map((w) => (
              <div key={w.code}>
                <strong>[{w.severity.toUpperCase()}] {w.title}:</strong> {w.detail}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 pt-1">
        4. Engineering Envelope &amp; Factor Profile
      </div>
    </section>
  );
}

export function PrintReportFooter({ data }: { data: PrintReportData }) {
  return (
    <section className="print-only space-y-4 mt-5 text-slate-900">
      {/* Substituted Calculation Sheet */}
      <div className="border border-slate-300 rounded p-3 print-avoid-break">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
          5. Calculation Sheet (Examiner Verification Audit)
        </h2>
        <table className="w-full text-[10.5px] border-collapse">
          <thead>
            <tr className="border-b border-slate-300 text-left text-slate-600">
              <th className="py-1 pr-2">#</th>
              <th className="py-1 pr-2">Step</th>
              <th className="py-1 pr-2">Symbolic &amp; Substituted Formula</th>
              <th className="py-1 text-right">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.traceSteps.map((s) => (
              <tr key={s.stepNumber}>
                <td className="py-1.5 pr-2 font-mono font-bold">{s.stepNumber}</td>
                <td className="py-1.5 pr-2 font-semibold">
                  <RichStepLabel text={s.label} />
                </td>
                <td className="py-1.5 pr-2 space-y-1">
                  <div className="text-slate-600">
                    <MathFormula inline tex={traceStringToLatex(s.formulaSymbolic)} />
                  </div>
                  <div className="text-slate-900">
                    <MathFormula inline tex={traceStringToLatex(s.formulaSubstituted)} />
                  </div>
                </td>
                <td className="py-1.5 font-mono font-bold text-right whitespace-nowrap tabular-nums">
                  {s.resultFormatted} {s.unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Assumptions & Applicability Limits */}
      <div className="grid grid-cols-2 gap-4 print-avoid-break">
        <div className="border border-slate-300 rounded p-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
            6. Engineering Assumptions
          </h2>
          <ul className="list-disc pl-4 space-y-1 text-[10.5px] text-slate-700">
            {(data.reference?.assumptions ?? data.assumptions).map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </div>

        <div className="border border-slate-300 rounded p-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
            7. Applicability Limits &amp; [VERIFY] Notes
          </h2>
          <ul className="list-disc pl-4 space-y-1 text-[10.5px] text-slate-700">
            {(data.reference?.limits ?? []).map((l, idx) => (
              <li key={idx}>{l}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Standard Citations */}
      <div className="border border-slate-300 rounded p-3 bg-slate-50 print-avoid-break">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-1.5">
          8. Standard Citations
        </h2>
        <div className="text-[10.5px] text-slate-700 space-y-1">
          {data.reference ? (
            <>
              <div>
                <strong>Primary Standard:</strong> {data.reference.standardTitle}
              </div>
              <div>
                <strong>Location:</strong> {data.reference.chapter} — {data.reference.section}
              </div>
              <div className="pt-1 overflow-x-auto">
                <MathFormula inline tex={data.reference.equationLatex} />
              </div>
            </>
          ) : (
            <div>
              ISO 281:2007 / NSWC-11 Handbook of Reliability Prediction Procedures for Mechanical
              Equipment
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
