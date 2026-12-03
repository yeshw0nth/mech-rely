import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  History,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ActiveModelDomain,
  BearingComponent,
  ComponentCatalog,
  FastenerComponent,
  GearComponent,
  HistoryEntry,
  SealComponent,
  ShaftComponent,
  SpringComponent,
} from '../../types/domain';

const DOMAIN_BADGES: Record<HistoryEntry['modelDomain'], string> = {
  bearing: 'ISO 281 Bearing',
  spring: 'NSWC-11 Spring',
  seal: 'NSWC-11 Seal',
  gear: 'NSWC-11 Gear',
  fastener: 'NSWC-11 Fastener',
  shaft: 'NSWC-11 Shaft',
};

const MODULE_TITLES: Record<ActiveModelDomain, string> = {
  bearing: 'SKF Rolling-Element Bearings',
  spring: 'Mechanical Springs (Ch. 4)',
  seal: 'Seals & Gaskets (Ch. 3)',
  gear: 'Gears & Splines (Ch. 8)',
  fastener: 'Threaded Fasteners (Ch. 16)',
  shaft: 'Mechanical Shafts (Ch. 20)',
};

export function HistoryDrawer({
  open,
  onClose,
  entries,
  onReloadEntry,
  onDeleteEntry,
  onClearAll,
  onImportEntries,
}: {
  open: boolean;
  onClose: () => void;
  entries: HistoryEntry[];
  onReloadEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onImportEntries: (imported: HistoryEntry[]) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mech-rely-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setImportStatus({ ok: false, message: 'Import failed: JSON root must be an array.' });
        return;
      }
      const valid = parsed.filter(
        (item): item is HistoryEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.timestampIso === 'string' &&
          typeof item.component === 'string' &&
          typeof item.modelDomain === 'string' &&
          item.inputs &&
          item.outputs
      );
      if (valid.length === 0) {
        setImportStatus({ ok: false, message: 'No valid MECH-RELY history entries found.' });
        return;
      }
      onImportEntries(valid);
      setImportStatus({ ok: true, message: `Imported ${valid.length} run(s).` });
    } catch {
      setImportStatus({ ok: false, message: 'Invalid JSON file format.' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#0F172A]/25 flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] h-full bg-white border-l border-[#D1D5DB] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[52px] px-4 border-b border-[#D1D5DB] bg-[#F9FAFB] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#1D4ED8]" />
            <span className="text-sm font-semibold text-[#0F172A]">
              Saved Analysis History ({entries.length})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-slate-600 cursor-pointer"
            aria-label="Close history drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* JSON Toolbar */}
        <div className="px-4 py-2.5 border-b border-[#D1D5DB] flex flex-wrap items-center justify-between gap-2 bg-white shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#D1D5DB] text-[#0F172A] cursor-pointer"
            >
              <Upload className="w-3 h-3" /> Import
            </button>
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#D1D5DB] text-[#0F172A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-3 h-3" /> Export
            </button>
          </div>

          <button
            type="button"
            disabled={entries.length === 0}
            onClick={onClearAll}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3 h-3" /> Clear All
          </button>
        </div>

        {importStatus && (
          <div
            className={`px-4 py-2 border-b text-xs font-medium ${
              importStatus.ok
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
            }`}
          >
            {importStatus.message}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#F4F5F7]">
          {entries.length === 0 ? (
            <div className="bg-white rounded border border-[#D1D5DB] p-8 text-center space-y-1.5">
              <History className="w-7 h-7 text-slate-300 mx-auto" />
              <div className="text-xs font-semibold text-[#0F172A]">No saved runs yet</div>
              <p className="text-[11px] text-slate-500">
                Click <strong>Save Run</strong> in the Workbench Inspector to store snapshots locally.
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="bg-white rounded border border-[#D1D5DB] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F172A] truncate">
                      {entry.component}
                    </div>
                    <div className="text-[10.5px] font-mono text-slate-500 mt-0.5">
                      {DOMAIN_BADGES[entry.modelDomain]} ·{' '}
                      {new Date(entry.timestampIso).toLocaleString()}
                    </div>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold border shrink-0 ${
                      entry.hasCriticalGuardrail
                        ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                        : entry.warningCount > 0
                        ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                        : 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                    }`}
                  >
                    {entry.hasCriticalGuardrail
                      ? 'CRIT'
                      : entry.warningCount > 0
                      ? `${entry.warningCount} WARN`
                      : 'PASS'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded bg-[#F9FAFB] border border-[#E5E7EB] px-2.5 py-1.5 text-[11px] font-mono tabular-nums">
                  <div>
                    <span className="text-slate-500">{entry.outputs.primaryLabel}: </span>
                    <strong className="text-[#0F172A]">{entry.outputs.primaryValue}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">{entry.outputs.secondaryLabel}: </span>
                    <strong className="text-[#0F172A]">{entry.outputs.secondaryValue}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-slate-500 hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onReloadEntry(entry);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-medium cursor-pointer"
                  >
                    Load <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function QuickCatalogueDrawer({
  open,
  onClose,
  activeDomain,
  catalog,
  onLoadBearing,
  onLoadSpring,
  onLoadSeal,
  onLoadGear,
  onLoadFastener,
  onLoadShaft,
}: {
  open: boolean;
  onClose: () => void;
  activeDomain: ActiveModelDomain;
  catalog: ComponentCatalog;
  onLoadBearing: (b: BearingComponent) => void;
  onLoadSpring: (s: SpringComponent) => void;
  onLoadSeal: (s: SealComponent) => void;
  onLoadGear: (g: GearComponent) => void;
  onLoadFastener: (f: FastenerComponent) => void;
  onLoadShaft: (s: ShaftComponent) => void;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (activeDomain === 'bearing') {
      return catalog.bearings
        .filter(
          (b) =>
            !q ||
            b.designation.toLowerCase().includes(q) ||
            b.subType.toLowerCase().includes(q)
        )
        .map((b) => ({
          id: b.id,
          title: b.designation,
          subtitle: `${b.subType} · ${b.boreMm}×${b.odMm}×${b.widthMm} mm`,
          spec: `C = ${b.dynamicLoadRatingC_kN} kN · C₀ = ${b.staticLoadRatingC0_kN} kN · Max ${b.limitingSpeedRpm.toLocaleString()} RPM`,
          onLoad: () => {
            onLoadBearing(b);
            onClose();
          },
        }));
    }
    if (activeDomain === 'spring') {
      return catalog.springs
        .filter(
          (s) =>
            !q ||
            s.designation.toLowerCase().includes(q) ||
            s.material.toLowerCase().includes(q)
        )
        .map((s) => ({
          id: s.id,
          title: s.designation,
          subtitle: `${s.subType} · ${s.material}`,
          spec: `TS = ${(s.tensileStrengthPsi / 1000).toFixed(0)} ksi · ${s.cycleRateCpm} cpm`,
          onLoad: () => {
            onLoadSpring(s);
            onClose();
          },
        }));
    }
    if (activeDomain === 'seal') {
      return catalog.seals
        .filter(
          (s) =>
            !q ||
            s.designation.toLowerCase().includes(q) ||
            s.material.toLowerCase().includes(q)
        )
        .map((s) => ({
          id: s.id,
          title: s.designation,
          subtitle: `${s.subType} · ${s.material}`,
          spec: `ΔP = ${s.pressureDiffPsi} psi · T(R) = ${s.ratedTempF}°F · f = ${s.surfaceFinishMicroIn} µin`,
          onLoad: () => {
            onLoadSeal(s);
            onClose();
          },
        }));
    }
    if (activeDomain === 'gear') {
      return catalog.gears
        .filter(
          (g) =>
            !q ||
            g.designation.toLowerCase().includes(q) ||
            g.lubricant.toLowerCase().includes(q)
        )
        .map((g) => ({
          id: g.id,
          title: g.designation,
          subtitle: `${g.subType} · ${g.lubricant}`,
          spec: `Vd = ${g.designSpeedRpm} RPM · Ld = ${g.designLoadLbs} lbs · AGMA ${g.agmaServiceFactor}`,
          onLoad: () => {
            onLoadGear(g);
            onClose();
          },
        }));
    }
    if (activeDomain === 'fastener') {
      return catalog.fasteners
        .filter(
          (f) =>
            !q ||
            f.designation.toLowerCase().includes(q) ||
            f.applicationTag.toLowerCase().includes(q)
        )
        .map((f) => ({
          id: f.id,
          title: `[${f.applicationTag}] ${f.designation}`,
          subtitle: f.subType,
          spec: `d = ${f.diameterMm} mm · L = ${f.lengthMm} mm · T = ${f.torqueNm} N·m`,
          onLoad: () => {
            onLoadFastener(f);
            onClose();
          },
        }));
    }
    return catalog.shafts
      .filter(
        (s) =>
          !q ||
          s.designation.toLowerCase().includes(q) ||
          s.applicationTag.toLowerCase().includes(q)
      )
      .map((s) => ({
        id: s.id,
        title: `[${s.applicationTag}] ${s.designation}`,
        subtitle: s.materialName,
        spec: `d = ${s.smallDiameterMm} mm · P = ${s.powerKw} kW · ${s.rpm} RPM`,
        onLoad: () => {
          onLoadShaft(s);
          onClose();
        },
      }));
  }, [
    activeDomain,
    catalog,
    query,
    onLoadBearing,
    onLoadSpring,
    onLoadSeal,
    onLoadGear,
    onLoadFastener,
    onLoadShaft,
    onClose,
  ]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#0F172A]/25 flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] h-full bg-white border-l border-[#D1D5DB] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[52px] px-4 border-b border-[#D1D5DB] bg-[#F9FAFB] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#0F172A] truncate">
              Quick Catalogue — {MODULE_TITLES[activeDomain]}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-slate-600 cursor-pointer"
            aria-label="Close catalogue drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[#D1D5DB] bg-white shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${MODULE_TITLES[activeDomain]}...`}
              className="w-full rounded border border-[#D1D5DB] bg-white pl-9 pr-3 py-1.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
          {rows.map((r) => (
            <div
              key={r.id}
              className="px-4 py-3 hover:bg-[#F9FAFB] flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-[#0F172A] truncate">{r.title}</div>
                <div className="text-[11px] text-slate-600 truncate">{r.subtitle}</div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">{r.spec}</div>
              </div>
              <button
                type="button"
                onClick={r.onLoad}
                className="px-2.5 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium shrink-0 cursor-pointer"
              >
                Load into Workbench
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
