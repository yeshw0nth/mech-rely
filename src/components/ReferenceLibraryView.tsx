import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Code2, Search } from 'lucide-react';
import type { ReferenceModelEntry } from '../types/domain';

interface ReferenceLibraryViewProps {
  references: ReferenceModelEntry[];
  highlightedId?: string | null;
}

/** Converts LaTeX math expressions in references.json to crisp Unicode math notation offline */
function formatReadableEquation(latex: string): string {
  return latex
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1) / ($2)')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\nu/g, 'ν')
    .replace(/\\theta/g, 'θ')
    .replace(/\\phi/g, 'φ')
    .replace(/\\pi/g, 'π')
    .replace(/\\cdot/g, ' · ')
    .replace(/\\times/g, ' × ')
    .replace(/\\quad/g, '   |   ')
    .replace(/\\le/g, '≤')
    .replace(/\\ge/g, '≥')
    .replace(/_\{([^}]+)\}/g, '_$1')
    .replace(/\^\{([^}]+)\}/g, '^($1)')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function ReferenceLibraryView({ references, highlightedId }: ReferenceLibraryViewProps) {
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [showRawLatex, setShowRawLatex] = useState<boolean>(false);

  const chapters = useMemo(
    () => Array.from(new Set(references.map((r) => r.chapter))),
    [references]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return references.filter(
      (r) =>
        (chapterFilter === 'all' || r.chapter === chapterFilter) &&
        (!q ||
          r.id.toLowerCase().includes(q) ||
          r.chapter.toLowerCase().includes(q) ||
          r.section.toLowerCase().includes(q) ||
          r.standardTitle.toLowerCase().includes(q) ||
          r.equationLatex.toLowerCase().includes(q) ||
          r.assumptions.some((a) => a.toLowerCase().includes(q)) ||
          r.limits.some((l) => l.toLowerCase().includes(q)))
    );
  }, [references, chapterFilter, query]);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setChapterFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              chapterFilter === 'all'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            All Chapters ({references.length})
          </button>
          {chapters.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChapterFilter(ch)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                chapterFilter === ch
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRawLatex((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
              showRawLatex
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            {showRawLatex ? 'Showing Raw LaTeX' : 'Raw LaTeX'}
          </button>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter equations, [VERIFY], L10..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* ISO 281:2007 Supplemental Citation Card */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-xs text-slate-800 space-y-1">
        <div className="font-bold text-blue-900">
          Primary Bearing Standard Citation: ISO 281:2007 (Rolling bearings — Dynamic load ratings and rating life)
        </div>
        <div className="font-mono text-[11px] text-slate-700">
          L₁₀ = (C / P)^p (p = 3 ball, 10/3 roller) · L₁₀ₕ = (10⁶ / 60n)·L₁₀ · L_nm = a₁ · a_ISO(κ, e_C·P_u/P) · L₁₀
        </div>
        <div className="text-slate-600">
          Used alongside NSWC-11 Chapter 7 (below) with explicit separation between statistical 90%-survival fatigue life (L₁₀) and constant-failure-rate MTBF approximations.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filtered.map((ref) => {
          const isHighlighted = highlightedId === ref.id;
          return (
            <article
              key={ref.id}
              className={`bg-white rounded-xl border p-5 shadow-2xs space-y-3 ${
                isHighlighted ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                      {ref.id}
                    </span>
                    <span className="text-xs font-semibold text-slate-600">{ref.section}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1.5">{ref.chapter}</h3>
                  <p className="text-xs text-slate-500">Citation: {ref.standardTitle}</p>
                </div>
              </div>

              <div className="rounded-lg bg-slate-900 text-slate-100 px-4 py-3 font-mono text-xs overflow-x-auto space-y-1">
                <div className="text-blue-200 text-[13px] font-semibold">
                  {formatReadableEquation(ref.equationLatex)}
                </div>
                {showRawLatex && (
                  <div className="text-slate-400 text-[11px] pt-1 border-t border-slate-700/80">
                    LaTeX: {ref.equationLatex}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Engineering Assumptions
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {ref.assumptions.map((a, idx) => (
                      <li
                        key={idx}
                        className={`leading-relaxed pl-3 border-l-2 ${
                          a.includes('STRICT ENGINEERING INTEGRITY')
                            ? 'border-blue-600 font-medium text-slate-900 bg-blue-50/50 py-1 pr-2 rounded-r'
                            : 'border-slate-200'
                        }`}
                      >
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Applicability Limits &amp; [VERIFY] Notes
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {ref.limits.map((l, idx) => {
                      const hasVerify = l.includes('[VERIFY]');
                      return (
                        <li
                          key={idx}
                          className={`leading-relaxed pl-3 border-l-2 ${
                            hasVerify
                              ? 'border-amber-500 bg-amber-50/70 py-1 pr-2 rounded-r text-amber-950'
                              : 'border-slate-200'
                          }`}
                        >
                          {hasVerify && (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 inline mr-1.5 -mt-0.5" />
                          )}
                          {l}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
