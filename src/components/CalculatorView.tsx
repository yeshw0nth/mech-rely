import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Printer,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ISO281_A1_TABLE,
  ISO281_EC_PRESETS,
  buildLoadRpmSafeZone,
  iso281Model,
  type BearingKind,
  type Iso281Input,
  type ReliabilityTarget,
} from '../lib/models/iso281';
import type { BearingComponent } from '../types/domain';

interface CalculatorViewProps {
  bearings: BearingComponent[];
  selectedBearingId: string;
  input: Iso281Input;
  onSelectBearing: (bearing: BearingComponent) => void;
  onChangeInput: (next: Iso281Input) => void;
  onSaveHistory: (input: Iso281Input) => void;
  onPrint?: () => void;
}

const RELIABILITY_OPTIONS: ReliabilityTarget[] = [90, 95, 96, 97, 98, 99];

function formatNumber(val: number, maxFrac = 2): string {
  if (!Number.isFinite(val)) return '—';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (val > 0 && val < 0.01) return val.toExponential(2);
  return val.toLocaleString('en-US', { maximumFractionDigits: maxFrac });
}

export function CalculatorView({
  bearings,
  selectedBearingId,
  input,
  onSelectBearing,
  onChangeInput,
  onSaveHistory,
  onPrint,
}: CalculatorViewProps) {
  const [loadMode, setLoadMode] = useState<'direct' | 'combined'>('direct');
  const [radialFR, setRadialFR] = useState<number>(input.radialLoadFR_kN ?? input.equivalentLoadP_kN);
  const [axialFA, setAxialFA] = useState<number>(input.axialLoadFA_kN ?? 0);
  const [factorX, setFactorX] = useState<number>(1.0);
  const [factorY, setFactorY] = useState<number>(1.4);

  const [useManualAIso, setUseManualAIso] = useState<boolean>(input.aIsoOverride !== undefined);
  const [manualAIsoValue, setManualAIsoValue] = useState<number>(input.aIsoOverride ?? 1.5);

  const [targetLifeHours, setTargetLifeHours] = useState<number>(20000);
  const [useModifiedCurve, setUseModifiedCurve] = useState<boolean>(false);
  const [copiedTrace, setCopiedTrace] = useState<boolean>(false);
  const [savedToast, setSavedToast] = useState<boolean>(false);

  const output = useMemo(() => iso281Model.calculate(input), [input]);

  const safeZoneData = useMemo(
    () => buildLoadRpmSafeZone(input, targetLifeHours, useModifiedCurve, 28),
    [input, targetLifeHours, useModifiedCurve]
  );

  const lifeSubscript =
    input.reliabilityPercent === 90 ? '10m' : `${100 - input.reliabilityPercent}m`;

  const handleBearingDropdown = (id: string) => {
    const found = bearings.find((b) => b.id === id);
    if (found) {
      onSelectBearing(found);
      if (loadMode === 'combined') {
        const defaultFr = Number((found.dynamicLoadRatingC_kN * 0.18).toFixed(2));
        setRadialFR(defaultFr);
        setAxialFA(0);
      }
    }
  };

  const updateCombinedLoad = (nextFr: number, nextFa: number, nextX: number, nextY: number) => {
    setRadialFR(nextFr);
    setAxialFA(nextFa);
    setFactorX(nextX);
    setFactorY(nextY);
    const computedP = Number((nextX * nextFr + nextY * nextFa).toFixed(4));
    onChangeInput({
      ...input,
      equivalentLoadP_kN: computedP,
      radialLoadFR_kN: nextFr,
      axialLoadFA_kN: nextFa,
    });
  };

  const handleLoadModeChange = (mode: 'direct' | 'combined') => {
    setLoadMode(mode);
    if (mode === 'direct') {
      onChangeInput({
        ...input,
        radialLoadFR_kN: undefined,
        axialLoadFA_kN: undefined,
      });
    } else {
      const nextFr = radialFR > 0 ? radialFR : input.equivalentLoadP_kN;
      updateCombinedLoad(nextFr, axialFA, factorX, factorY);
    }
  };

  const handleToggleManualAIso = (checked: boolean) => {
    setUseManualAIso(checked);
    onChangeInput({
      ...input,
      aIsoOverride: checked ? manualAIsoValue : undefined,
    });
  };

  const handleCopyTrace = async () => {
    const lines = [
      `MECH-RELY Lite — ISO 281:2007 Trace (${input.designation ?? 'Custom Bearing'})`,
      `Inputs: C=${input.dynamicLoadRatingC_kN} kN, C0=${input.staticLoadRatingC0_kN} kN, Pu=${input.fatigueLoadLimitPu_kN} kN, P=${input.equivalentLoadP_kN} kN, n=${input.rpm} RPM, R=${input.reliabilityPercent}%, kappa=${input.lubricationKappa}, eC=${input.contaminationEc}`,
      ...output.traceSteps.map(
        (s) =>
          `${s.stepNumber}. ${s.label}: ${s.formulaSymbolic} -> ${s.formulaSubstituted} = ${s.resultFormatted} ${s.unit}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedTrace(true);
      setTimeout(() => setCopiedTrace(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleSaveRun = () => {
    onSaveHistory(input);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const allMessages = [...output.validation.errors, ...output.validation.warnings];
  const hasCritical = allMessages.some((m) => m.severity === 'critical');
  const hasWarning = allMessages.some((m) => m.severity === 'warning');

  const speedSliderMax = Math.max(
    Math.round(input.limitingSpeedRpm * 1.25),
    input.rpm + 500,
    5000
  );
  const loadSliderMax = Math.max(
    Number((input.staticLoadRatingC0_kN * 1.2).toFixed(1)),
    input.equivalentLoadP_kN + 1,
    10
  );

  // Determine if operating point is inside target life + static + speed safe zone
  const reqRevTarget =
    (60 * input.rpm * targetLifeHours) /
    (1e6 * (useModifiedCurve ? Math.max(0.1, output.a1 * output.aIso) : 1.0));
  const maxAllowedPAtCurrentRpm =
    reqRevTarget > 0 ? input.dynamicLoadRatingC_kN / Math.pow(reqRevTarget, 1 / output.exponentP) : Infinity;

  const isInsideLifeCurve = input.equivalentLoadP_kN <= maxAllowedPAtCurrentRpm;
  const isPointSafe =
    output.validation.valid && !hasCritical && !hasWarning && isInsideLifeCurve;

  const operatingDotColor = hasCritical
    ? '#DC2626'
    : hasWarning || !isInsideLifeCurve
    ? '#D97706'
    : '#059669';

  const chartYMax = Number(
    Math.max(
      input.staticLoadRatingC0_kN * 1.15,
      input.equivalentLoadP_kN * 1.15,
      ...safeZoneData.map((d) => d.maxLoadForTargetLife_kN)
    ).toFixed(2)
  );

  return (
    <div className="space-y-6">
      {/* Live Engineering Guardrails Banner */}
      {allMessages.length > 0 ? (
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
                  <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5 animate-pulse" />
                ) : isWarn ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold">{msg.title}</span>
                    {msg.metric && (
                      <span
                        className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border tabular-nums ${
                          isCrit
                            ? 'bg-white border-red-200 text-red-700'
                            : isWarn
                            ? 'bg-white border-amber-200 text-amber-800'
                            : 'bg-white border-blue-200 text-blue-700'
                        }`}
                      >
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
      ) : (
        <div className="no-print rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-emerald-900">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            All Engineering Guardrails Passed
            <span className="font-normal text-emerald-700 hidden sm:inline">
              — Within static brinelling limit (P &lt; 0.8 C₀) and catalog limiting speed
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
            s₀ = {formatNumber(output.staticSafetyFactorS0, 2)} · Speed{' '}
            {formatNumber(output.speedUtilizationPercent, 1)}%
          </span>
        </div>
      )}

      {/* Main 12-Column Engineering Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Input Form */}
        <div className="no-print xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                Bearing & Operating Parameters
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select SKF catalog bearing or customize ratings
              </p>
            </div>
            <span className="font-mono text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-semibold">
              ISO 281:2007
            </span>
          </div>

          {/* Catalog Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              SKF Bearing Catalog Preset
            </label>
            <select
              value={selectedBearingId}
              onChange={(e) => handleBearingDropdown(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 hover:bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {bearings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.designation} — {b.boreMm}×{b.odMm}×{b.widthMm} mm ({b.bearingKind === 'ball' ? 'Ball' : 'Roller'}, C={b.dynamicLoadRatingC_kN} kN)
                </option>
              ))}
            </select>
          </div>

          {/* Bearing Type & Ratings */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rolling Element Geometry (Exponent p)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['ball', 'roller'] as BearingKind[]).map((kind) => {
                  const active = input.bearingKind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() =>
                        onChangeInput({
                          ...input,
                          bearingKind: kind,
                          designation: `${input.designation ?? 'Custom'}`,
                        })
                      }
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {kind === 'ball' ? 'Ball Bearing (p = 3)' : 'Roller Bearing (p = 10/3)'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dynamic Rating C (kN)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={input.dynamicLoadRatingC_kN}
                onChange={(e) =>
                  onChangeInput({ ...input, dynamicLoadRatingC_kN: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Static Rating C₀ (kN)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={input.staticLoadRatingC0_kN}
                onChange={(e) =>
                  onChangeInput({ ...input, staticLoadRatingC0_kN: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fatigue Limit Pᵤ / Cᵤ (kN)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={input.fatigueLoadLimitPu_kN}
                onChange={(e) =>
                  onChangeInput({ ...input, fatigueLoadLimitPu_kN: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Limiting Speed (RPM)
              </label>
              <input
                type="number"
                step="100"
                min="100"
                value={input.limitingSpeedRpm}
                onChange={(e) =>
                  onChangeInput({ ...input, limitingSpeedRpm: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {/* Load Configuration */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Applied Bearing Load
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => handleLoadModeChange('direct')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    loadMode === 'direct'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Direct P
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadModeChange('combined')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    loadMode === 'combined'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  X·F_R + Y·F_A
                </button>
              </div>
            </div>

            {loadMode === 'direct' ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Equivalent Dynamic Load P (kN)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.05"
                    value={input.equivalentLoadP_kN}
                    onChange={(e) =>
                      onChangeInput({ ...input, equivalentLoadP_kN: Number(e.target.value) })
                    }
                    className="w-24 text-right font-mono text-xs font-semibold px-2 py-1 rounded border border-slate-300 focus:border-blue-600 focus:outline-none tabular-nums"
                  />
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={loadSliderMax}
                  step={0.1}
                  value={Math.min(loadSliderMax, Math.max(0.1, input.equivalentLoadP_kN))}
                  onChange={(e) =>
                    onChangeInput({ ...input, equivalentLoadP_kN: Number(e.target.value) })
                  }
                  className="w-full"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                  <span>0.1 kN</span>
                  <span>0.8·C₀ = {(input.staticLoadRatingC0_kN * 0.8).toFixed(1)} kN</span>
                  <span>C₀ = {input.staticLoadRatingC0_kN} kN</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Radial Load F_R (kN)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={radialFR}
                    onChange={(e) =>
                      updateCombinedLoad(Number(e.target.value), axialFA, factorX, factorY)
                    }
                    className="w-full font-mono rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Axial Load F_A (kN)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={axialFA}
                    onChange={(e) =>
                      updateCombinedLoad(radialFR, Number(e.target.value), factorX, factorY)
                    }
                    className="w-full font-mono rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Radial Factor X
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={factorX}
                    onChange={(e) =>
                      updateCombinedLoad(radialFR, axialFA, Number(e.target.value), factorY)
                    }
                    className="w-full font-mono rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Thrust Factor Y
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={factorY}
                    onChange={(e) =>
                      updateCombinedLoad(radialFR, axialFA, factorX, Number(e.target.value))
                    }
                    className="w-full font-mono rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-2 flex items-center justify-between text-xs font-mono pt-1 border-t border-slate-200/80">
                  <span className="text-slate-600">Resulting Equivalent P:</span>
                  <span className="font-bold text-blue-700 tabular-nums">
                    {input.equivalentLoadP_kN.toFixed(3)} kN
                  </span>
                </div>
              </div>
            )}

            {/* Rotational Speed */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Operating Speed n (RPM)
                </label>
                <input
                  type="number"
                  step="50"
                  min="10"
                  value={input.rpm}
                  onChange={(e) => onChangeInput({ ...input, rpm: Number(e.target.value) })}
                  className="w-24 text-right font-mono text-xs font-semibold px-2 py-1 rounded border border-slate-300 focus:border-blue-600 focus:outline-none tabular-nums"
                />
              </div>
              <input
                type="range"
                min={50}
                max={speedSliderMax}
                step={50}
                value={Math.min(speedSliderMax, Math.max(50, input.rpm))}
                onChange={(e) => onChangeInput({ ...input, rpm: Number(e.target.value) })}
                className="w-full"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>50 RPM</span>
                <span>Limiting: {input.limitingSpeedRpm.toLocaleString()} RPM</span>
              </div>
            </div>
          </div>

          {/* ISO 281:2007 Systems Parameters (a1, kappa, eC) */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
              ISO 281:2007 Modified Life Parameters
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Survival Reliability (a₁ Table 2)
              </label>
              <select
                value={input.reliabilityPercent}
                onChange={(e) =>
                  onChangeInput({
                    ...input,
                    reliabilityPercent: Number(e.target.value) as ReliabilityTarget,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium focus:border-blue-600 focus:outline-none"
              >
                {RELIABILITY_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}% Survival ({r === 90 ? 'L₁₀m' : `L_${100 - r}m`}) — a₁ ={' '}
                    {ISO281_A1_TABLE[r].toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Lubrication Viscosity Ratio κ = ν/ν₁
                </label>
                <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                  κ = {input.lubricationKappa.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={4.0}
                step={0.05}
                value={Math.min(4.0, Math.max(0.1, input.lubricationKappa))}
                onChange={(e) =>
                  onChangeInput({ ...input, lubricationKappa: Number(e.target.value) })
                }
                className="w-full"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>0.1 (Boundary)</span>
                <span>1.0 (Full Film)</span>
                <span>4.0 (Max EHL)</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Contamination Factor e_C
                </label>
                <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                  e_C = {input.contaminationEc.toFixed(2)}
                </span>
              </div>
              <select
                value={
                  ISO281_EC_PRESETS.some((p) => p.value === input.contaminationEc)
                    ? input.contaminationEc
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    onChangeInput({ ...input, contaminationEc: Number(e.target.value) });
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium mb-2 focus:border-blue-600 focus:outline-none"
              >
                {ISO281_EC_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label} — {p.note}
                  </option>
                ))}
                <option value="custom">Custom e_C value</option>
              </select>
              <input
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={Math.min(1.0, Math.max(0.05, input.contaminationEc))}
                onChange={(e) =>
                  onChangeInput({ ...input, contaminationEc: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>

            <div className="pt-1 flex items-center justify-between gap-3 bg-slate-50 rounded-lg border border-slate-200 px-3 py-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useManualAIso}
                  onChange={(e) => handleToggleManualAIso(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Override a_ISO manually
              </label>
              {useManualAIso ? (
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="50"
                  value={manualAIsoValue}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setManualAIsoValue(v);
                    onChangeInput({ ...input, aIsoOverride: v });
                  }}
                  className="w-20 text-right font-mono text-xs font-semibold px-2 py-1 rounded border border-slate-300 bg-white tabular-nums"
                />
              ) : (
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Auto: {output.aIso.toFixed(3)}
                </span>
              )}
            </div>
          </div>

          {/* Save & Print Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleSaveRun}
              className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold py-2.5 px-3 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              {savedToast ? <Check className="w-4 h-4 text-emerald-400" /> : <BookmarkPlus className="w-4 h-4" />}
              {savedToast ? 'Saved Snapshot' : 'Save Snapshot'}
            </button>
            <button
              type="button"
              onClick={() => (onPrint ? onPrint() : window.print())}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold py-2.5 px-3 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF Report
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: KPIs, Integrity Note, Safe-Zone Chart, Glass-Box Trace */}
        <div className="xl:col-span-7 space-y-5">
          {/* 4 Live KPI Cards */}
          <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Basic Life L₁₀
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
                {formatNumber(output.l10MillionRev, 2)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">Million Revs</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Basic Life L<sub>10h</sub>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-blue-700 tabular-nums">
                {formatNumber(output.l10Hours, 1)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">
                Hours @ {input.rpm.toLocaleString()} RPM
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Modified L<sub>{lifeSubscript}h</sub>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-emerald-700 tabular-nums">
                {formatNumber(output.l10mHours, 1)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                {formatNumber(output.l10mMillionRev, 1)} M rev (a_ISO={output.aIso.toFixed(2)})
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Static Safety s₀
              </div>
              <div
                className={`mt-1.5 text-xl font-bold font-mono tabular-nums ${
                  output.staticSafetyFactorS0 <= 1.0
                    ? 'text-red-600'
                    : output.staticSafetyFactorS0 <= 1.25
                    ? 'text-amber-600'
                    : 'text-slate-900'
                }`}
              >
                {formatNumber(output.staticSafetyFactorS0, 2)}×
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                P/C₀ = {output.staticLoadRatioPercent.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Strict Engineering Integrity Note */}
          <div className="no-print rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700">
            <ShieldAlert className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-900">Engineering Integrity Note:</span>{' '}
              ISO 281:2007 <span className="font-mono font-semibold">L₁₀</span> rating life is the
              statistical subsurface fatigue life at <strong>90% survival probability</strong> (10%
              cumulative fatigue failure), <strong>NOT</strong> a constant-failure-rate MTBF and{' '}
              <strong>NOT</strong> a full Weibull reliability model.
            </div>
          </div>

          {/* Interactive Load vs. RPM Safe-Zone Chart */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Interactive Load vs. RPM Safe-Zone Envelope
                </h3>
                <p className="text-xs text-slate-500">
                  Maximum allowable load P (kN) across RPM for target life, bounded by 0.8·C₀
                  brinelling threshold &amp; limiting speed
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setUseModifiedCurve((v) => !v)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                    useModifiedCurve
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}
                >
                  {useModifiedCurve ? `Curve: Modified L_${lifeSubscript}h` : 'Curve: Basic L₁₀h'}
                </button>
                <span
                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold border ${
                    isPointSafe
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : hasCritical
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {isPointSafe
                    ? 'Point in Safe Zone'
                    : hasCritical
                    ? 'Guardrail Breach'
                    : 'Outside Target Life'}
                </span>
              </div>
            </div>

            {/* Target Life Slider */}
            <div className="no-print bg-slate-50 rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Target Design Life Envelope
                </label>
                <div className="flex items-center gap-1.5">
                  {[8760, 20000, 40000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetLifeHours(preset)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border cursor-pointer ${
                        targetLifeHours === preset
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {preset.toLocaleString()}h
                    </button>
                  ))}
                  <span className="font-mono text-xs font-bold text-blue-700 ml-1 tabular-nums">
                    {targetLifeHours.toLocaleString()} hrs
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={1000}
                max={100000}
                step={500}
                value={targetLifeHours}
                onChange={(e) => setTargetLifeHours(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>1,000 hrs</span>
                <span>25,000 hrs</span>
                <span>50,000 hrs</span>
                <span>100,000 hrs</span>
              </div>
            </div>

            {/* Recharts Safe-Zone Visualization */}
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={safeZoneData}
                  margin={{ top: 12, right: 20, left: 4, bottom: 12 }}
                >
                  <defs>
                    <linearGradient id="safeZoneFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="rpm"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}k`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    label={{
                      value: 'Speed n (RPM)',
                      position: 'insideBottom',
                      offset: -6,
                      fontSize: 11,
                      fill: '#475569',
                    }}
                  />
                  <YAxis
                    domain={[0, chartYMax]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    label={{
                      value: 'Load P (kN)',
                      angle: -90,
                      position: 'insideLeft',
                      fontSize: 11,
                      fill: '#475569',
                    }}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      `${Number(value).toFixed(2)} kN`,
                      name === 'maxLoadForTargetLife_kN'
                        ? `Max P for ${targetLifeHours.toLocaleString()}h`
                        : name,
                    ]}
                    labelFormatter={(rpm: number) => `Speed: ${Number(rpm).toLocaleString()} RPM`}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      borderColor: '#CBD5E1',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="maxLoadForTargetLife_kN"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fill="url(#safeZoneFill)"
                    name="maxLoadForTargetLife_kN"
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="staticSafeLimit_kN"
                    stroke="#D97706"
                    strokeDasharray="5 5"
                    strokeWidth={1.5}
                    dot={false}
                    name="0.8·C₀ Brinelling Warning"
                    isAnimationActive={false}
                  />
                  <ReferenceLine
                    y={input.staticLoadRatingC0_kN}
                    stroke="#DC2626"
                    strokeDasharray="4 4"
                    label={{
                      value: `C₀=${input.staticLoadRatingC0_kN} kN`,
                      position: 'insideTopRight',
                      fill: '#DC2626',
                      fontSize: 10,
                    }}
                  />
                  {input.limitingSpeedRpm > 0 && (
                    <ReferenceLine
                      x={input.limitingSpeedRpm}
                      stroke="#DC2626"
                      strokeDasharray="4 4"
                      label={{
                        value: `n_lim=${input.limitingSpeedRpm.toLocaleString()}`,
                        position: 'insideTopLeft',
                        fill: '#DC2626',
                        fontSize: 10,
                      }}
                    />
                  )}
                  {output.validation.valid && (
                    <ReferenceDot
                      x={input.rpm}
                      y={input.equivalentLoadP_kN}
                      r={6}
                      fill={operatingDotColor}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Glass-Box Calculation Trace */}
          <div className="no-print bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Glass-Box Calculation Trace (Examiner Calculator Audit)
                </h3>
                <p className="text-xs text-slate-500">
                  Exact symbolic equations and substituted values for independent verification
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyTrace}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer"
              >
                {copiedTrace ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedTrace ? 'Copied Trace' : 'Copy Trace'}
              </button>
            </div>

            {output.traceSteps.length === 0 ? (
              <div className="p-5 text-xs text-red-600 font-medium">
                Enter valid positive parameters to generate the glass-box trace.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {output.traceSteps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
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
        </div>
      </div>
    </div>
  );
}
