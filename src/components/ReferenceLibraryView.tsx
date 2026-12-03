import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Code2, Search } from 'lucide-react';
import type { ReferenceModelEntry } from '../types/domain';
import { MathFormula } from './ui/MathFormula';

interface ReferenceLibraryViewProps {
  references: ReferenceModelEntry[];
  highlightedId?: string | null;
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
    <div className="space-y-6">
      <div className="bg-white rounded-md border border-[#D1D5DB] p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 bg-[#F0F2F5] border border-[#D1D5DB] p-0.5 rounded-md">
          <button
            type="button"
            onClick={() => setChapterFilter('all')}
            className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
              chapterFilter === 'all'
                ? 'bg-white text-[#0F172A] border border-[#D1D5DB] font-semibold'
                : 'text-slate-600 hover:text-[#0F172A] border border-transparent'
            }`}
          >
            All ({references.length})
          </button>
          {chapters.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChapterFilter(ch)}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                chapterFilter === ch
                  ? 'bg-white text-[#0F172A] border border-[#D1D5DB] font-semibold'
                  : 'text-slate-600 hover:text-[#0F172A] border border-transparent'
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
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium border cursor-pointer ${
              showRawLatex
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'bg-[#F0F2F5] text-[#0F172A] border-[#D1D5DB] hover:bg-[#E2E6EC]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Raw TeX Source
          </button>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter equations, [VERIFY]..."
              className="w-full rounded border border-[#D1D5DB] bg-white pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* ISO 281:2007 Supplemental Card */}
      <div className="rounded-md border border-[#93C5FD] bg-[#EFF6FF] p-6 space-y-2">
        <div className="text-sm font-semibold text-[#1E3A8A]">
          ISO 281:2007 — Rolling Bearings: Dynamic Load Ratings &amp; Rating Life
        </div>
        <div className="rounded bg-white border border-[#BFDBFE] px-4 py-2.5 overflow-x-auto text-[#0F172A]">
          <MathFormula tex="L_{10} = \left(\frac{C}{P}\right)^p \quad (p=3\text{ ball},\; 10/3\text{ roller}) \qquad L_{10h} = \frac{10^6}{60n}\,L_{10} \qquad L_{nm} = a_1 \cdot a_{\mathrm{ISO}}(\kappa, e_C P_u / P) \cdot L_{10}" />
        </div>
        <p className="text-xs text-slate-700 leading-relaxed">
          Used alongside NSWC-11 Chapter 7 with strict separation between 90%-survival fatigue life (L
          <sub>10</sub>) and constant-failure-rate MTBF approximations.
        </p>
      </div>

      <div className="space-y-4">
        {filtered.map((ref) => {
          const isHighlighted = highlightedId === ref.id;
          return (
            <article
              key={ref.id}
              className={`bg-white rounded-md border p-6 space-y-4 ${
                isHighlighted ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]' : 'border-[#D1D5DB]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-[#D1D5DB]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                    <span className="font-mono font-semibold text-[#0F172A]">{ref.id}</span>
                    <span className="text-slate-300">|</span>
                    <span className="font-medium text-slate-600">{ref.section}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#0F172A] mt-2">{ref.chapter}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{ref.standardTitle}</p>
                </div>
              </div>

              <div className="rounded bg-[#F6F7F9] border border-[#D1D5DB] px-4 py-3 overflow-x-auto space-y-2">
                <div className="text-[#0F172A]">
                  <MathFormula tex={ref.equationLatex} />
                </div>
                {showRawLatex && (
                  <div className="font-mono text-slate-600 text-[11px] pt-2 border-t border-[#D1D5DB]">
                    TeX: {ref.equationLatex}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Engineering Assumptions
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {ref.assumptions.map((a, idx) => (
                      <li
                        key={idx}
                        className={`pl-3 border-l-2 ${
                          a.includes('STRICT ENGINEERING INTEGRITY')
                            ? 'border-[#1D4ED8] font-medium text-[#0F172A] bg-[#EFF6FF] py-1.5 pr-3 rounded-r'
                            : 'border-[#D1D5DB]'
                        }`}
                      >
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Applicability Limits &amp; [VERIFY] Notes
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {ref.limits.map((l, idx) => {
                      const hasVerify = l.includes('[VERIFY]');
                      return (
                        <li
                          key={idx}
                          className={`pl-3 border-l-2 ${
                            hasVerify
                              ? 'border-[#B45309] bg-[#FFFBEB] py-1.5 pr-3 rounded-r text-[#78350F]'
                              : 'border-[#D1D5DB]'
                          }`}
                        >
                          {hasVerify && (
                            <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] inline mr-1.5 -mt-0.5" />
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

      <footer className="rounded-md border border-[#D1D5DB] bg-white px-5 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <span>
          Procedural 3D CAD geometry builders inspired by{' '}
          <a
            href="https://github.com/avsthiago/mechanisms-wiki"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-[#1D4ED8] hover:underline"
          >
            mechanisms.wiki
          </a>{' '}
          (MIT License).
        </span>
        <span className="font-mono text-[11px] text-slate-500">
          Offline deterministic math kernel · ISO 281 &amp; NSWC-11
        </span>
      </footer>
    </div>
  );
}
