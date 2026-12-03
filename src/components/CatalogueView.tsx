import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import type {
  BearingComponent,
  ComponentCatalog,
  FastenerComponent,
  GearComponent,
  SealComponent,
  ShaftComponent,
  SpringComponent,
} from '../types/domain';
import { SegmentedControl } from './ui/Primitives';

interface CatalogueViewProps {
  catalog: ComponentCatalog;
  onLoadBearing: (bearing: BearingComponent) => void;
  onLoadSpring: (spring: SpringComponent) => void;
  onLoadSeal: (seal: SealComponent) => void;
  onLoadGear: (gear: GearComponent) => void;
  onLoadFastener: (fastener: FastenerComponent) => void;
  onLoadShaft: (shaft: ShaftComponent) => void;
  onOpenReference: (refId: string) => void;
}

type CategoryFilter = 'all' | 'bearing' | 'spring' | 'seal' | 'gear' | 'fastener' | 'shaft';

export function CatalogueView({
  catalog,
  onLoadBearing,
  onLoadSpring,
  onLoadSeal,
  onLoadGear,
  onLoadFastener,
  onLoadShaft,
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

  const fasteners = useMemo(
    () =>
      catalog.fasteners.filter(
        (f) =>
          (filter === 'all' || filter === 'fastener') &&
          (!q ||
            f.designation.toLowerCase().includes(q) ||
            f.applicationTag.toLowerCase().includes(q) ||
            f.subType.toLowerCase().includes(q))
      ),
    [catalog.fasteners, filter, q]
  );

  const shafts = useMemo(
    () =>
      catalog.shafts.filter(
        (s) =>
          (filter === 'all' || filter === 'shaft') &&
          (!q ||
            s.designation.toLowerCase().includes(q) ||
            s.applicationTag.toLowerCase().includes(q) ||
            s.materialName.toLowerCase().includes(q))
      ),
    [catalog.shafts, filter, q]
  );

  const totalCount =
    catalog.bearings.length +
    catalog.springs.length +
    catalog.seals.length +
    catalog.gears.length +
    catalog.fasteners.length +
    catalog.shafts.length;

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="bg-white rounded-md border border-[#D1D5DB] p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <SegmentedControl
          fullWidth={false}
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: `All (${totalCount})` },
            { id: 'bearing', label: `Bearings (${catalog.bearings.length})` },
            { id: 'spring', label: `Springs (${catalog.springs.length})` },
            { id: 'seal', label: `Seals (${catalog.seals.length})` },
            { id: 'gear', label: `Gears (${catalog.gears.length})` },
            { id: 'fastener', label: `Fasteners (${catalog.fasteners.length})` },
            { id: 'shaft', label: `Shafts (${catalog.shafts.length})` },
          ]}
        />

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKF 6206, Viton, Spur..."
            className="w-full rounded border border-[#D1D5DB] bg-white pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
      </div>

      {/* Bearings Table */}
      {bearings.length > 0 && (
        <div className="bg-white rounded-md border border-[#D1D5DB] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#D1D5DB] bg-[#F0F2F5] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                SKF Rolling-Element Bearings
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Catalog ratings C, C<sub>0</sub>, P<sub>u</sub>, limiting speed, and boundary
                dimensions (d × D × B)
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#0F172A] bg-white border border-[#D1D5DB] px-2.5 py-1 rounded tabular-nums">
              {bearings.length} Models
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D1D5DB] bg-[#F6F7F9] text-[11px] uppercase tracking-wider text-slate-500 font-semibold h-11">
                  <th className="py-3 px-6">Designation</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 font-mono">d × D × B (mm)</th>
                  <th className="py-3 px-4 font-mono text-right">C (kN)</th>
                  <th className="py-3 px-4 font-mono text-right">
                    C<sub>0</sub> (kN)
                  </th>
                  <th className="py-3 px-4 font-mono text-right">
                    P<sub>u</sub> (kN)
                  </th>
                  <th className="py-3 px-4 font-mono text-right">Limiting RPM</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D1D5DB]">
                {bearings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F6F7F9] transition-colors min-h-[52px]">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-[#0F172A] text-sm">{b.designation}</div>
                      <div className="text-xs text-slate-500">{b.subType}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                      {b.bearingKind === 'ball' ? 'Ball (p=3)' : 'Roller (p=10/3)'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 tabular-nums">
                      {b.boreMm} × {b.odMm} × {b.widthMm}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#0F172A] text-right tabular-nums">
                      {b.dynamicLoadRatingC_kN.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 text-right tabular-nums">
                      {b.staticLoadRatingC0_kN.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 text-right tabular-nums">
                      {b.fatigueLoadLimitPu_kN.toFixed(3)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 text-right tabular-nums">
                      {b.limitingSpeedRpm.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onLoadBearing(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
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

      {/* Springs, Seals, Gears */}
      {(springs.length > 0 || seals.length > 0 || gears.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {springs.length > 0 && (
            <div className="bg-white rounded-md border border-[#D1D5DB] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#D1D5DB] pb-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">Springs (NSWC Ch. 4)</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F0F2F5] border border-[#D1D5DB] text-slate-600">
                  {springs.length}
                </span>
              </div>
              <div className="space-y-3">
                {springs.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded bg-[#F0F2F5] border border-[#D1D5DB] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[#0F172A]">{s.designation}</div>
                    <div className="text-xs text-slate-600">
                      {s.subType} · {s.material}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                      {s.wireDiameterIn ? (
                        <>
                          D<sub>W</sub>={s.wireDiameterIn}&quot; · D<sub>C</sub>=
                          {s.meanCoilDiameterIn}&quot; · N<sub>a</sub>={s.activeCoilsNa}
                        </>
                      ) : (
                        <>
                          OD={s.odIn}&quot; · ID={s.idIn}&quot; · t={s.thicknessIn}&quot;
                        </>
                      )}{' '}
                      · {s.cycleRateCpm} cpm
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#D1D5DB]">
                      <button
                        type="button"
                        onClick={() => onOpenReference(s.referenceModelId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadSpring(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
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
            <div className="bg-white rounded-md border border-[#D1D5DB] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#D1D5DB] pb-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">Seals (NSWC Ch. 3)</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F0F2F5] border border-[#D1D5DB] text-slate-600">
                  {seals.length}
                </span>
              </div>
              <div className="space-y-3">
                {seals.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded bg-[#F0F2F5] border border-[#D1D5DB] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[#0F172A]">{s.designation}</div>
                    <div className="text-xs text-slate-600">
                      {s.subType} · {s.material}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                      ΔP={s.pressureDiffPsi} psi · T<sub>R</sub>={s.ratedTempF}°F · f=
                      {s.surfaceFinishMicroIn} µin
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#D1D5DB]">
                      <button
                        type="button"
                        onClick={() => onOpenReference(s.referenceModelId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadSeal(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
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
            <div className="bg-white rounded-md border border-[#D1D5DB] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#D1D5DB] pb-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">Gears (NSWC Ch. 8)</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F0F2F5] border border-[#D1D5DB] text-slate-600">
                  {gears.length}
                </span>
              </div>
              <div className="space-y-3">
                {gears.map((g) => (
                  <div
                    key={g.id}
                    className="p-4 rounded bg-[#F0F2F5] border border-[#D1D5DB] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[#0F172A]">{g.designation}</div>
                    <div className="text-xs text-slate-600">
                      {g.subType} · {g.lubricant}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                      V<sub>d</sub>={g.designSpeedRpm} RPM · L<sub>D</sub>={g.designLoadLbs} lbs ·
                      AGMA={g.agmaServiceFactor}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#D1D5DB]">
                      <button
                        type="button"
                        onClick={() => onOpenReference(g.referenceModelId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadGear(g)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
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

      {/* Fasteners & Shafts */}
      {(fasteners.length > 0 || shafts.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {fasteners.length > 0 && (
            <div className="bg-white rounded-md border border-[#D1D5DB] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#D1D5DB] pb-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Threaded Fasteners (NSWC Ch. 16)
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F0F2F5] border border-[#D1D5DB] text-slate-600">
                  {fasteners.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {fasteners.map((f) => (
                  <div
                    key={f.id}
                    className="p-4 rounded bg-[#F0F2F5] border border-[#D1D5DB] space-y-2"
                  >
                    <div className="text-[11px] font-mono text-[#1D4ED8] font-semibold">
                      {f.applicationTag}
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A]">{f.designation}</div>
                    <div className="text-xs text-slate-600">{f.subType}</div>
                    <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                      d={f.diameterMm} mm · L={f.lengthMm} mm · T={f.torqueNm} N·m
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#D1D5DB]">
                      <button
                        type="button"
                        onClick={() => onOpenReference(f.referenceModelId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadFastener(f)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                      >
                        Load <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {shafts.length > 0 && (
            <div className="bg-white rounded-md border border-[#D1D5DB] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#D1D5DB] pb-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">Shafts (NSWC Ch. 20)</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F0F2F5] border border-[#D1D5DB] text-slate-600">
                  {shafts.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shafts.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded bg-[#F0F2F5] border border-[#D1D5DB] space-y-2"
                  >
                    <div className="text-[11px] font-mono text-[#1D4ED8] font-semibold">
                      {s.applicationTag}
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A]">{s.designation}</div>
                    <div className="text-xs text-slate-600">{s.materialName}</div>
                    <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                      d={s.smallDiameterMm} mm · P={s.powerKw} kW · {s.rpm} RPM
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#D1D5DB]">
                      <button
                        type="button"
                        onClick={() => onOpenReference(s.referenceModelId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadShaft(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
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
