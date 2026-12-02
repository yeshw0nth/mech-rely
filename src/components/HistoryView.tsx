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

const DOMAIN_BADGES: Record<HistoryEntry['modelDomain'], string> = {
  bearing: 'ISO 281 Bearing',
  spring: 'NSWC-11 Spring',
  seal: 'NSWC-11 Seal',
  gear: 'NSWC-11 Gear',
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
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" />
            Analysis History (Auto-Saved to Browser Storage)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatically logs valid runs across all 4 models in{' '}
            <code className="font-mono">localStorage</code> with JSON export/import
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear All
          </button>
        </div>
      </div>

      {importStatus && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            importStatus.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {importStatus.message}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2 shadow-2xs">
          <History className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-700">No saved runs yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Calculations in any module are automatically saved here, or you can import a previously
            exported <code className="font-mono">.json</code> history file.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-3">Component</th>
                  <th className="py-2.5 px-3">Model &amp; Version</th>
                  <th className="py-2.5 px-3">Primary Output</th>
                  <th className="py-2.5 px-3">Secondary Output</th>
                  <th className="py-2.5 px-3">Guardrails</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(entry.timestampIso).toLocaleString()}
                      {entry.autoSaved && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                          auto
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">{entry.component}</td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                        {DOMAIN_BADGES[entry.modelDomain]} v{entry.modelVersion}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <span className="text-slate-500 mr-1">{entry.outputs.primaryLabel}:</span>
                      <span className="font-bold text-blue-700">{entry.outputs.primaryValue}</span>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <span className="text-slate-500 mr-1">{entry.outputs.secondaryLabel}:</span>
                      <span className="font-semibold text-emerald-700">
                        {entry.outputs.secondaryValue}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
                          entry.hasCriticalGuardrail
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : entry.warningCount > 0
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {entry.hasCriticalGuardrail
                          ? 'CRITICAL'
                          : entry.warningCount > 0
                          ? `${entry.warningCount} WARN`
                          : 'PASS'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => onReloadEntry(entry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Re-load Run <ArrowUpRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="inline-flex items-center p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
