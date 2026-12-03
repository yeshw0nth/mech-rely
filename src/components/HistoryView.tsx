import { useRef, useState } from 'react';
import { ArrowUpRight, Download, History, Trash2, Upload } from 'lucide-react';
import type { HistoryEntry } from '../types/domain';

interface HistoryViewProps {
  entries: HistoryEntry[];
  onReloadEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onImportEntries: (imported: HistoryEntry[]) => void;
}

const DOMAIN_LABELS: Record<HistoryEntry['modelDomain'], string> = {
  bearing: 'ISO 281 Bearing',
  spring: 'NSWC-11 Spring',
  seal: 'NSWC-11 Seal',
  gear: 'NSWC-11 Gear',
  fastener: 'NSWC-11 Fastener',
  shaft: 'NSWC-11 Shaft',
};

export function HistoryView({
  entries,
  onReloadEntry,
  onDeleteEntry,
  onClearAll,
  onImportEntries,
}: HistoryViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);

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
      const validEntries = parsed.filter(
        (item): item is HistoryEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.timestampIso === 'string' &&
          typeof item.component === 'string' &&
          typeof item.modelDomain === 'string' &&
          item.inputs &&
          item.outputs
      );
      if (validEntries.length === 0) {
        setImportStatus({
          ok: false,
          message: 'No valid MECH-RELY history entries found in JSON file.',
        });
        return;
      }
      onImportEntries(validEntries);
      setImportStatus({
        ok: true,
        message: `Imported ${validEntries.length} run(s) into local history.`,
      });
    } catch {
      setImportStatus({ ok: false, message: 'Invalid JSON file format.' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-md border border-[#D1D5DB] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
            <History className="w-5 h-5 text-[#1D4ED8]" />
            Saved Analysis Runs
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Snapshots stored locally in browser <code className="font-mono">localStorage</code> —
            use <strong className="text-[#0F172A]">Save Run</strong> inside any calculator panel
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium bg-[#F0F2F5] hover:bg-[#E2E6EC] text-[#0F172A] border border-[#D1D5DB] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium bg-[#F0F2F5] hover:bg-[#E2E6EC] text-[#0F172A] border border-[#D1D5DB] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear All
          </button>
        </div>
      </div>

      {importStatus && (
        <div
          className={`rounded-md border px-4 py-3 text-xs font-medium ${
            importStatus.ok
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
          }`}
        >
          {importStatus.message}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="bg-white rounded-md border border-[#D1D5DB] p-12 text-center space-y-2">
          <History className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-semibold text-[#0F172A]">No saved runs yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click <strong className="text-[#0F172A]">Save Run</strong> in any module calculator to
            archive an engineering snapshot, or import a previously exported{' '}
            <code className="font-mono">.json</code> file.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-md border border-[#D1D5DB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D1D5DB] bg-[#F0F2F5] text-[11px] uppercase tracking-wider text-slate-600 font-semibold h-12">
                  <th className="py-3 px-6">Timestamp</th>
                  <th className="py-3 px-4">Component</th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">Primary Output</th>
                  <th className="py-3 px-4">Secondary Output</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D1D5DB]">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F6F7F9] transition-colors h-14">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {new Date(entry.timestampIso).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#0F172A] text-sm">
                      {entry.component}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {DOMAIN_LABELS[entry.modelDomain]} v{entry.modelVersion}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-500 mr-1">{entry.outputs.primaryLabel}:</span>
                      <span className="font-bold text-[#0F172A]">{entry.outputs.primaryValue}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-500 mr-1">{entry.outputs.secondaryLabel}:</span>
                      <span className="font-semibold text-[#0F172A]">
                        {entry.outputs.secondaryValue}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded font-mono text-[11px] font-semibold border ${
                          entry.hasCriticalGuardrail
                            ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                            : entry.warningCount > 0
                            ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                            : 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                        }`}
                      >
                        {entry.hasCriticalGuardrail
                          ? 'CRITICAL'
                          : entry.warningCount > 0
                          ? `${entry.warningCount} WARN`
                          : 'PASS'}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => onReloadEntry(entry)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                      >
                        Re-load Run <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="inline-flex items-center p-1.5 rounded text-slate-400 hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
