import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import type {
  BearingComponent,
  ComponentCatalog,
  GearComponent,
  SealComponent,
  SpringComponent,
} from '../types/domain';

interface CatalogueViewProps {
  catalog: ComponentCatalog;
  onLoadBearing: (bearing: BearingComponent) => void;
  onLoadSpring: (spring: SpringComponent) => void;
  onLoadSeal: (seal: SealComponent) => void;
  onLoadGear: (gear: GearComponent) => void;
  onOpenReference: (refId: string) => void;
}

type CategoryFilter = 'all' | 'bearing' | 'spring' | 'seal' | 'gear';

export function CatalogueView({
  catalog,
  onLoadBearing,
  onLoadSpring,
  onLoadSeal,
  onLoadGear,
  onOpenReference,
}: CatalogueViewProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();

  const bearings = useMemo(
    () =>
      catalog.bearings.filter(
        (b) =>
          (filter === 'all' || filter === 'bearing') &&
          (!q ||
            b.designation.toLowerCase().includes(q) ||
            b.subType.toLowerCase().includes(q) ||
            b.notes.toLowerCase().includes(q))
      ),
    [catalog.bearings, filter, q]
  );

  const springs = useMemo(
    () =>
      catalog.springs.filter(
        (s) =>
          (filter === 'all' || filter === 'spring') &&
          (!q ||
            s.designation.toLowerCase().includes(q) ||
            s.material.toLowerCase().includes(q) ||
            s.subType.toLowerCase().includes(q))
      ),
    [catalog.springs, filter, q]
  );

  const seals = useMemo(
    () =>
      catalog.seals.filter(
        (s) =>
          (filter === 'all' || filter === 'seal') &&
          (!q ||
            s.designation.toLowerCase().includes(q) ||
            s.material.toLowerCase().includes(q) ||
            s.subType.toLowerCase().includes(q))
      ),
    [catalog.seals, filter, q]
  );

  const gears = useMemo(
    () =>
      catalog.gears.filter(
        (g) =>
          (filter === 'all' || filter === 'gear') &&
          (!q ||
            g.designation.toLowerCase().includes(q) ||
            g.subType.toLowerCase().includes(q) ||
            g.lubricant.toLowerCase().includes(q))
      ),
    [catalog.gears, filter, q]
  );

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', `All (${catalog.bearings.length + catalog.springs.length + catalog.seals.length + catalog.gears.length})`],
              ['bearing', `SKF Bearings (${catalog.bearings.length})`],
              ['spring', `Springs (${catalog.springs.length})`],
              ['seal', `Seals (${catalog.seals.length})`],
              ['gear', `Gears (${catalog.gears.length})`],
            ] as [CategoryFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === key
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search designation or material..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Bearings Table */}
      {bearings.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                SKF Rolling-Element Bearings (ISO 281:2007 Ready)
              </h2>
              <p className="text-xs text-slate-500">
                Catalog dynamic C, static C₀, fatigue limit Pᵤ, limiting speed, and boundary dimensions
              </p>
            </div>
            <span className="font-mono text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
              {bearings.length} models
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Designation</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3 font-mono">d × D × B (mm)</th>
                  <th className="py-2.5 px-3 font-mono text-right">C (kN)</th>
                  <th className="py-2.5 px-3 font-mono text-right">C₀ (kN)</th>
                  <th className="py-2.5 px-3 font-mono text-right">Pᵤ (kN)</th>
                  <th className="py-2.5 px-3 font-mono text-right">n_lim (RPM)</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bearings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{b.designation}</div>
                      <div className="text-[11px] text-slate-500">{b.subType}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded font-mono text-[11px] font-semibold border ${
                          b.bearingKind === 'ball'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        }`}
                      >
                        {b.bearingKind === 'ball' ? 'Ball (p=3)' : 'Roller (p=10/3)'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 tabular-nums">
                      {b.boreMm} × {b.odMm} × {b.widthMm}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-slate-900 text-right tabular-nums">
                      {b.dynamicLoadRatingC_kN.toFixed(1)}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 text-right tabular-nums">
                      {b.staticLoadRatingC0_kN.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 text-right tabular-nums">
                      {b.fatigueLoadLimitPu_kN.toFixed(3)}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 text-right tabular-nums">
                      {b.limitingSpeedRpm.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onLoadBearing(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Load <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sample Springs, Seals, Gears */}
      {(springs.length > 0 || seals.length > 0 || gears.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {springs.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Sample Springs (NSWC Ch. 4)</h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                  Reference Data
                </span>
              </div>
              <div className="space-y-3">
                {springs.map((s) => (
                  <div key={s.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-xs font-bold text-slate-900">{s.designation}</div>
                    <div className="text-[11px] text-slate-600">
                      {s.subType} · {s.material}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700">
                      {s.wireDiameterIn ? `Dw=${s.wireDiameterIn}" · Dc=${s.meanCoilDiameterIn}" · Na=${s.activeCoilsNa}` : `OD=${s.odIn}" · ID=${s.idIn}" · t=${s.thicknessIn}"`}
                      {' · '}CR={s.cycleRateCpm} cpm
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenReference(s.referenceModelId)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadSpring(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Load <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {seals.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Sample Seals (NSWC Ch. 3)</h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                  Reference Data
                </span>
              </div>
              <div className="space-y-3">
                {seals.map((s) => (
                  <div key={s.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-xs font-bold text-slate-900">{s.designation}</div>
                    <div className="text-[11px] text-slate-600">
                      {s.subType} · {s.material}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700">
                      ΔP={s.pressureDiffPsi} psi · T_R={s.ratedTempF}°F · f={s.surfaceFinishMicroIn} μin
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenReference(s.referenceModelId)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadSeal(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Load <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {gears.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Sample Gears (NSWC Ch. 8)</h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                  Reference Data
                </span>
              </div>
              <div className="space-y-3">
                {gears.map((g) => (
                  <div key={g.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-xs font-bold text-slate-900">{g.designation}</div>
                    <div className="text-[11px] text-slate-600">
                      {g.subType} · {g.lubricant}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700">
                      Vd={g.designSpeedRpm} RPM · Ld={g.designLoadLbs} lbs · AGMA={g.agmaServiceFactor}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenReference(g.referenceModelId)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadGear(g)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Load <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
