import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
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
import { lbfToN, nToLbf, roundClean, type UnitSystem } from '../lib/units';
import type { BearingComponent, ReferenceModelEntry } from '../types/domain';
import { SegmentedControl, UnitInput } from './ui/Primitives';
import { BearingSchematicSvg } from './ui/TechnicalSchematics';
import { InspectorAccordion, WorkbenchShell } from './ui/WorkbenchShell';

interface CalculatorViewProps {
  bearings: BearingComponent[];
  selectedBearingId: string;
  input: Iso281Input;
  reference: ReferenceModelEntry | null;
  unitSystem: UnitSystem;
  onSelectBearing: (bearing: BearingComponent) => void;
  onChangeInput: (next: Iso281Input) => void;
  onBrowseCatalogue: () => void;
  onReset: () => void;
  onSaveRun: () => void;
}

const RELIABILITY_OPTIONS: ReliabilityTarget[] = [90, 95, 96, 97, 98, 99];

function formatMetric(val: number, maxFrac = 1): string {
  if (!Number.isFinite(val)) return '—';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (val > 0 && val < 0.01) return val.toExponential(2);
  return val.toLocaleString('en-US', { maximumFractionDigits: maxFrac });
}

function niceCeil(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 10;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step =
    norm <= 1
      ? 1
      : norm <= 1.5
      ? 1.5
      : norm <= 2
      ? 2
      : norm <= 2.5
      ? 2.5
      : norm <= 3
      ? 3
      : norm <= 4
      ? 4
      : norm <= 5
      ? 5
      : norm <= 6
      ? 6
      : norm <= 8
      ? 8
      : 10;
  return step * mag;
}

export function CalculatorView({
  bearings,
  selectedBearingId,
  input,
  reference,
  unitSystem,
  onSelectBearing,
  onChangeInput,
  onBrowseCatalogue,
  onReset,
  onSaveRun,
}: CalculatorViewProps) {
  const [loadMode, setLoadMode] = useState<'direct' | 'combined'>('direct');
  const [radialFR, setRadialFR] = useState<number>(
    input.radialLoadFR_kN ?? input.equivalentLoadP_kN
  );
  const [axialFA, setAxialFA] = useState<number>(input.axialLoadFA_kN ?? 0);
  const [factorX, setFactorX] = useState<number>(1.0);
  const [factorY, setFactorY] = useState<number>(1.4);

  const [useManualAIso, setUseManualAIso] = useState<boolean>(
    input.aIsoOverride !== undefined
  );
  const [manualAIsoValue, setManualAIsoValue] = useState<number>(input.aIsoOverride ?? 1.5);

  useEffect(() => {
    setUseManualAIso(input.aIsoOverride !== undefined);
    if (input.aIsoOverride !== undefined) {
      setManualAIsoValue(input.aIsoOverride);
    }
  }, [input.aIsoOverride]);

  useEffect(() => {
    if (input.radialLoadFR_kN !== undefined || input.axialLoadFA_kN !== undefined) {
      setLoadMode('combined');
      setRadialFR(input.radialLoadFR_kN ?? input.equivalentLoadP_kN);
      setAxialFA(input.axialLoadFA_kN ?? 0);
    } else {
      setLoadMode('direct');
      setRadialFR(input.equivalentLoadP_kN);
      setAxialFA(0);
    }
  }, [input.radialLoadFR_kN, input.axialLoadFA_kN, input.equivalentLoadP_kN]);

  const [targetLifeHours, setTargetLifeHours] = useState<number>(20000);
  const [useModifiedCurve, setUseModifiedCurve] = useState<boolean>(false);

  const isSi = unitSystem === 'si';
  const loadUnit = isSi ? 'kN' : 'lbf';
  const dispLoad = (kn: number) =>
    isSi ? roundClean(kn, 3) : roundClean(nToLbf(kn * 1000), 0);
  const toKn = (val: number) => (isSi ? val : lbfToN(val) / 1000);

  const output = useMemo(() => iso281Model.calculate(input), [input]);
  const safeZoneDataRaw = useMemo(
    () => buildLoadRpmSafeZone(input, targetLifeHours, useModifiedCurve, 28),
    [input, targetLifeHours, useModifiedCurve]
  );

  const safeZoneData = useMemo(
    () =>
      safeZoneDataRaw.map((d) => ({
        ...d,
        maxLoadDisplay: dispLoad(d.maxLoadForTargetLife_kN),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [safeZoneDataRaw, isSi]
  );

  const matchedCatalogueId = useMemo(() => {
    const selected = bearings.find((b) => b.id === selectedBearingId);
    if (
      selected &&
      selected.bearingKind === input.bearingKind &&
      Math.abs(selected.dynamicLoadRatingC_kN - input.dynamicLoadRatingC_kN) < 1e-6 &&
      Math.abs(selected.staticLoadRatingC0_kN - input.staticLoadRatingC0_kN) < 1e-6 &&
      Math.abs(selected.fatigueLoadLimitPu_kN - input.fatigueLoadLimitPu_kN) < 1e-6 &&
      selected.limitingSpeedRpm === input.limitingSpeedRpm
    ) {
      return selected.id;
    }
    return 'custom';
  }, [bearings, selectedBearingId, input]);

  const modLifeTail = input.reliabilityPercent === 90 ? '10m' : `${100 - input.reliabilityPercent}m`;

  const handleBearingDropdown = (id: string) => {
    if (id === 'custom') return;
    const found = bearings.find((b) => b.id === id);
    if (!found) return;
    onSelectBearing(found);
    if (loadMode === 'combined') {
      const defaultFr = Number((found.dynamicLoadRatingC_kN * 0.18).toFixed(2));
      setRadialFR(defaultFr);
      setAxialFA(0);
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

  const allMessages = [...output.validation.errors, ...output.validation.warnings];
  const hasCritical = allMessages.some((m) => m.severity === 'critical');
  const hasWarning = allMessages.some((m) => m.severity === 'warning');

  const reqRevTarget =
    (60 * input.rpm * targetLifeHours) /
    (1e6 * (useModifiedCurve ? Math.max(0.1, output.a1 * output.aIso) : 1.0));
  const maxAllowedPAtCurrentRpm =
    reqRevTarget > 0
      ? input.dynamicLoadRatingC_kN / Math.pow(reqRevTarget, 1 / output.exponentP)
      : Infinity;
  const isInsideLifeCurve = input.equivalentLoadP_kN <= maxAllowedPAtCurrentRpm;
  const isPointSafe =
    output.validation.valid && !hasCritical && !hasWarning && isInsideLifeCurve;

  const operatingDotColor = hasCritical
    ? '#B91C1C'
    : hasWarning || !isInsideLifeCurve
    ? '#B45309'
    : '#15803D';

  const c0Disp = dispLoad(input.staticLoadRatingC0_kN);
  const pDisp = dispLoad(input.equivalentLoadP_kN);
  const chartYMax = niceCeil(
    Math.max(
      c0Disp * 1.18,
      pDisp * 1.15,
      ...safeZoneData.map((d) => d.maxLoadDisplay)
    )
  );

  const speedSliderMax = Math.max(
    Math.round(input.limitingSpeedRpm * 1.25),
    input.rpm + 500,
    5000
  );
  const l10Years = Number.isFinite(output.l10Hours) ? output.l10Hours / 8760 : 0;
  const l10mYears = Number.isFinite(output.l10mHours) ? output.l10mHours / 8760 : 0;

  const activeCatalogBearing = bearings.find((b) => b.id === selectedBearingId) ?? bearings[0];
  const boreMm = activeCatalogBearing?.boreMm ?? 30;
  const odMm = activeCatalogBearing?.odMm ?? 62;
  const widthMm = activeCatalogBearing?.widthMm ?? 16;
  const speedPct = Math.round(output.speedUtilizationPercent);
  const bearingTelemetry = `${input.rpm.toLocaleString()} RPM (${speedPct}% Lim) · s₀ ${output.staticSafetyFactorS0.toFixed(
    2
  )}× · Thermal: ${speedPct > 100 ? 'Over' : speedPct > 80 ? 'High' : 'Nominal'}`;

  const dominantBearingDriver =
    output.staticLoadRatioPercent > 80
      ? `Static Load Ratio P/C₀ (${output.staticLoadRatioPercent.toFixed(0)}%)`
      : output.speedUtilizationPercent > 80
      ? `Speed Utilization (${speedPct}% of limit)`
      : `Life Modification a_ISO (${output.aIso.toFixed(2)}×)`;

  return (
    <WorkbenchShell
      presetSelectSlot={
        <select
          value={matchedCatalogueId}
          onChange={(e) => handleBearingDropdown(e.target.value)}
          className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
        >
          {bearings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.designation} — {b.boreMm}×{b.odMm}×{b.widthMm} mm (C = {dispLoad(b.dynamicLoadRatingC_kN)} {loadUnit})
            </option>
          ))}
          {matchedCatalogueId === 'custom' && (
            <option value="custom">Custom / Modified Bearing Ratings</option>
          )}
        </select>
      }
      onBrowseCatalogue={onBrowseCatalogue}
      onReset={onReset}
      onSaveRun={onSaveRun}
      accordionsSlot={
        <>
          <InspectorAccordion
            title="Material & Ratings"
            summary={`C=${dispLoad(input.dynamicLoadRatingC_kN)} ${loadUnit} · ${input.bearingKind}`}
            defaultOpen={true}
          >
            <SegmentedControl
              value={input.bearingKind}
              onChange={(kind: BearingKind) => onChangeInput({ ...input, bearingKind: kind })}
              options={[
                { id: 'ball', label: 'Ball (p = 3)' },
                { id: 'roller', label: 'Roller (p = 10/3)' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Dynamic C"
                value={dispLoad(input.dynamicLoadRatingC_kN)}
                onChange={(v) => onChangeInput({ ...input, dynamicLoadRatingC_kN: toKn(v) })}
                unit={loadUnit}
                step={isSi ? 0.1 : 50}
                min={0.1}
                tooltip="ISO 281 basic dynamic load rating C giving 1 million revolutions at 90% reliability."
              />
              <UnitInput
                label={
                  <>
                    Static C<sub>0</sub>
                  </>
                }
                value={dispLoad(input.staticLoadRatingC0_kN)}
                onChange={(v) => onChangeInput({ ...input, staticLoadRatingC0_kN: toKn(v) })}
                unit={loadUnit}
                step={isSi ? 0.1 : 50}
                min={0.1}
                tooltip="Basic static load rating C0. Brinelling warning triggers above 0.8 × C0."
              />
              <UnitInput
                label={
                  <>
                    Fatigue P<sub>u</sub>
                  </>
                }
                value={dispLoad(input.fatigueLoadLimitPu_kN)}
                onChange={(v) => onChangeInput({ ...input, fatigueLoadLimitPu_kN: toKn(v) })}
                unit={loadUnit}
                step={isSi ? 0.01 : 10}
                min={0}
                tooltip="Fatigue load limit Pu below which raceway subsurface fatigue theoretically vanishes."
              />
              <UnitInput
                label="Limit RPM"
                value={input.limitingSpeedRpm}
                onChange={(v) => onChangeInput({ ...input, limitingSpeedRpm: v })}
                unit="RPM"
                step={100}
                min={100}
                tooltip="Catalog thermal/mechanical limiting speed."
              />
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Operating Duty"
            summary={`P=${dispLoad(input.equivalentLoadP_kN)} ${loadUnit} · ${input.rpm} RPM`}
            defaultOpen={true}
          >
            <SegmentedControl
              value={loadMode}
              onChange={handleLoadModeChange}
              options={[
                { id: 'direct', label: 'Direct Load P' },
                {
                  id: 'combined',
                  label: (
                    <>
                      X·F<sub>R</sub> + Y·F<sub>A</sub>
                    </>
                  ),
                },
              ]}
            />
            {loadMode === 'direct' ? (
              <UnitInput
                label="Equivalent Load P"
                value={dispLoad(input.equivalentLoadP_kN)}
                onChange={(v) => onChangeInput({ ...input, equivalentLoadP_kN: toKn(v) })}
                unit={loadUnit}
                step={isSi ? 0.1 : 25}
                min={0.05}
                tooltip="Equivalent dynamic bearing load P for basic rating life (C/P)^p."
              />
            ) : (
              <div className="bg-[#F9FAFB] border border-[#D1D5DB] rounded p-2.5 space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <UnitInput
                    label={
                      <>
                        Radial F<sub>R</sub>
                      </>
                    }
                    value={dispLoad(radialFR)}
                    onChange={(v) => updateCombinedLoad(toKn(v), axialFA, factorX, factorY)}
                    unit={loadUnit}
                    step={isSi ? 0.1 : 25}
                  />
                  <UnitInput
                    label={
                      <>
                        Axial F<sub>A</sub>
                      </>
                    }
                    value={dispLoad(axialFA)}
                    onChange={(v) => updateCombinedLoad(radialFR, toKn(v), factorX, factorY)}
                    unit={loadUnit}
                    step={isSi ? 0.1 : 25}
                  />
                  <UnitInput
                    label="Factor X"
                    value={factorX}
                    onChange={(v) => updateCombinedLoad(radialFR, axialFA, v, factorY)}
                    unit="—"
                    step={0.05}
                  />
                  <UnitInput
                    label="Factor Y"
                    value={factorY}
                    onChange={(v) => updateCombinedLoad(radialFR, axialFA, factorX, v)}
                    unit="—"
                    step={0.05}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono pt-1.5 border-t border-[#D1D5DB]">
                  <span className="text-slate-600">Equivalent P</span>
                  <strong className="text-[#0F172A] tabular-nums">
                    {dispLoad(input.equivalentLoadP_kN)} {loadUnit}
                  </strong>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <UnitInput
                label="Rotational Speed n"
                value={input.rpm}
                onChange={(v) => onChangeInput({ ...input, rpm: v })}
                unit="RPM"
                step={50}
                min={10}
                tooltip="Shaft speed in RPM governing L10h hours and thermal speed warnings."
              />
              <input
                type="range"
                min={50}
                max={speedSliderMax}
                step={50}
                value={Math.min(speedSliderMax, Math.max(50, input.rpm))}
                onChange={(e) => onChangeInput({ ...input, rpm: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Environment & Factors"
            summary={`R=${input.reliabilityPercent}% · κ=${input.lubricationKappa} · eC=${input.contaminationEc}`}
            defaultOpen={false}
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Target Reliability (ISO 281 Table 2)
              </label>
              <select
                value={input.reliabilityPercent}
                onChange={(e) =>
                  onChangeInput({
                    ...input,
                    reliabilityPercent: Number(e.target.value) as ReliabilityTarget,
                  })
                }
                className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium focus:border-[#1D4ED8] focus:outline-none"
              >
                {RELIABILITY_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}% Survival ({r === 90 ? 'L10m' : `L${100 - r}m`}) — a₁ ={' '}
                    {ISO281_A1_TABLE[r].toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Viscosity Ratio κ"
                value={input.lubricationKappa}
                onChange={(v) => onChangeInput({ ...input, lubricationKappa: v })}
                unit="ν/ν₁"
                step={0.05}
                min={0.1}
                max={4.0}
                tooltip="Ratio of actual oil viscosity to rated viscosity at operating speed/temp."
              />
              <UnitInput
                label={
                  <>
                    Contam. e<sub>C</sub>
                  </>
                }
                value={input.contaminationEc}
                onChange={(v) => onChangeInput({ ...input, contaminationEc: v })}
                unit="0–1"
                step={0.05}
                min={0.05}
                max={1.0}
                tooltip="ISO 281 contamination factor (eC < 0.4 injects abrasive debris particles)."
              />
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
              className="w-full rounded border border-[#D1D5DB] bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              {ISO281_EC_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
              <option value="custom">Custom contamination factor</option>
            </select>

            <div className="flex items-center justify-between gap-2 rounded bg-[#F9FAFB] border border-[#D1D5DB] px-2.5 py-1.5">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useManualAIso}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setUseManualAIso(checked);
                    onChangeInput({
                      ...input,
                      aIsoOverride: checked ? manualAIsoValue : undefined,
                    });
                  }}
                  className="rounded border-[#D1D5DB] text-[#1D4ED8]"
                />
                <span>
                  Manual a<sub>ISO</sub>
                </span>
              </label>
              {useManualAIso ? (
                <input
                  type="number"
                  step={0.1}
                  min={0.1}
                  max={50}
                  value={manualAIsoValue}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setManualAIsoValue(v);
                    onChangeInput({ ...input, aIsoOverride: v });
                  }}
                  className="w-20 rounded border border-[#D1D5DB] bg-white px-2 py-1 text-right font-mono text-xs font-semibold tabular-nums"
                />
              ) : (
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  Auto: {output.aIso.toFixed(3)}
                </span>
              )}
            </div>
          </InspectorAccordion>
        </>
      }
      metrics={[
        {
          label: (
            <>
              Basic Rating Life L<sub>10h</sub>
            </>
          ),
          value: `${formatMetric(output.l10Hours, 1)} hrs`,
          subtext: `~${l10Years.toFixed(2)} yrs · ${formatMetric(output.l10MillionRev, 2)} M rev`,
          statusIndicator: 'normal',
          tooltip: 'ISO 281 statistical subsurface fatigue life at 90% survival probability.',
        },
        {
          label: (
            <>
              Modified Life L<sub>{modLifeTail}h</sub>
            </>
          ),
          value: `${formatMetric(output.l10mHours, 1)} hrs`,
          subtext: (
            <>
              ~{l10mYears.toFixed(2)} yrs · a<sub>ISO</sub> = {output.aIso.toFixed(2)}
            </>
          ),
          statusIndicator: 'normal',
          tooltip: 'Life adjusted for reliability (a1), lubrication (κ), and cleanliness (eC).',
        },
        {
          label: (
            <>
              Static Safety Factor s<sub>0</sub>
            </>
          ),
          value: `${formatMetric(output.staticSafetyFactorS0, 2)}×`,
          subtext: (
            <>
              P/C<sub>0</sub> = {output.staticLoadRatioPercent.toFixed(1)}% · Speed {speedPct}%
            </>
          ),
          statusIndicator:
            output.staticSafetyFactorS0 <= 1.0
              ? 'critical'
              : output.staticSafetyFactorS0 <= 1.25
              ? 'warning'
              : 'normal',
          tooltip: 'Static brinelling margin C0 / P; keep s0 > 1.25 for normal industrial duty.',
        },
      ]}
      engineeringSummary={
        <>
          Expected ISO 281 L<sub>10h</sub> fatigue life is{' '}
          <strong className="text-[#0F172A]">
            {formatMetric(output.l10Hours, 0)} hours (~{l10Years.toFixed(2)} yrs)
          </strong>{' '}
          at {input.rpm.toLocaleString()} RPM; primary stress factor is{' '}
          <strong className="text-[#0F172A]">{dominantBearingDriver}</strong>.
        </>
      }
      validation={output.validation}
      componentTitle={input.designation ?? 'Custom Bearing'}
      spec3D={{
        kind: 'bearing',
        telemetry: bearingTelemetry,
        params: {
          bearingKind: input.bearingKind,
          boreMm,
          odMm,
          widthMm,
          rpm: input.rpm,
          limitingSpeedRpm: input.limitingSpeedRpm,
          equivalentLoadP_kN: input.equivalentLoadP_kN,
          radialLoadFR_kN: input.radialLoadFR_kN,
          axialLoadFA_kN: input.axialLoadFA_kN,
          staticLoadRatingC0_kN: input.staticLoadRatingC0_kN,
          staticSafetyFactorS0: output.staticSafetyFactorS0,
          contaminationEc: input.contaminationEc,
        },
      }}
      schematic2DSvg={<BearingSchematicSvg kind={input.bearingKind} />}
      curveTabLabel="Safe-Zone Curve"
      traceSteps={output.traceSteps}
      traceCopyHeader={`MECH-RELY — ISO 281:2007 Trace (${input.designation ?? 'Custom Bearing'})`}
      assumptions={iso281Model.assumptions}
      reference={reference}
      integrityBanner="ISO 281:2007 L₁₀ rating life is statistical fatigue life at 90% survival probability, NOT constant-failure-rate MTBF or a full Weibull model."
      curveSlot={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Load vs. RPM Safe-Zone Envelope
              </h3>
              <p className="text-xs text-slate-500">
                Allowable load P across RPM bounded by 0.8·C<sub>0</sub> &amp; limiting speed
              </p>
            </div>
            <div className="no-print flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setUseModifiedCurve((v) => !v)}
                className={`px-2 py-1 rounded text-xs font-mono font-medium border cursor-pointer ${
                  useModifiedCurve
                    ? 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                    : 'bg-[#F0F2F5] text-[#0F172A] border-[#D1D5DB]'
                }`}
              >
                {useModifiedCurve ? (
                  <>
                    Modified L<sub>{modLifeTail}h</sub>
                  </>
                ) : (
                  <>
                    Basic L<sub>10h</sub>
                  </>
                )}
              </button>
              <span
                className={`px-2 py-1 rounded text-xs font-mono font-semibold border ${
                  isPointSafe
                    ? 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                    : hasCritical
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                    : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                }`}
              >
                {isPointSafe ? 'Safe Zone' : hasCritical ? 'Limit Breach' : 'Outside Target'}
              </span>
            </div>
          </div>

          <div className="no-print rounded bg-[#F4F5F7] border border-[#D1D5DB] px-3 py-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-700">Target Life</span>
            <input
              type="range"
              min={1000}
              max={100000}
              step={500}
              value={targetLifeHours}
              onChange={(e) => setTargetLifeHours(Number(e.target.value))}
              className="flex-1 min-w-[120px]"
            />
            <div className="flex items-center gap-1">
              {[8760, 20000, 40000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTargetLifeHours(preset)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono border cursor-pointer ${
                    targetLifeHours === preset
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-white text-slate-700 border-[#D1D5DB]'
                  }`}
                >
                  {preset.toLocaleString()}h
                </button>
              ))}
              <span className="font-mono text-xs font-bold text-[#0F172A] ml-1 tabular-nums">
                {targetLifeHours.toLocaleString()} hrs
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={safeZoneData}
                margin={{ top: 18, right: 20, left: 10, bottom: 26 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#D1D5DB" />
                <XAxis
                  dataKey="rpm"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}k`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  label={{
                    value: 'Speed n (RPM)',
                    position: 'bottom',
                    offset: 8,
                    fontSize: 11,
                    fill: '#334155',
                  }}
                />
                <YAxis
                  domain={[0, chartYMax]}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  width={54}
                  label={{
                    value: `Load P (${loadUnit})`,
                    angle: -90,
                    position: 'insideLeft',
                    offset: 0,
                    fontSize: 11,
                    fill: '#334155',
                  }}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${Number(value).toFixed(isSi ? 2 : 0)} ${loadUnit}`,
                    name === 'maxLoadDisplay'
                      ? `Max P (${targetLifeHours.toLocaleString()} hrs)`
                      : name,
                  ]}
                  labelFormatter={(rpm: number) => `Speed: ${Number(rpm).toLocaleString()} RPM`}
                  contentStyle={{
                    fontSize: '12px',
                    borderRadius: '4px',
                    borderColor: '#D1D5DB',
                    boxShadow: 'none',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="maxLoadDisplay"
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  fill="#1D4ED8"
                  fillOpacity={0.08}
                  name="maxLoadDisplay"
                  isAnimationActive={false}
                />
                <ReferenceLine
                  y={Number((0.8 * c0Disp).toFixed(2))}
                  stroke="#B45309"
                  strokeDasharray="5 5"
                  strokeWidth={1.5}
                  label={{
                    value: `0.8·C₀ = ${(0.8 * c0Disp).toFixed(isSi ? 1 : 0)} ${loadUnit}`,
                    position: 'insideBottomRight',
                    fill: '#B45309',
                    fontSize: 10,
                  }}
                />
                <ReferenceLine
                  y={c0Disp}
                  stroke="#B91C1C"
                  strokeDasharray="4 4"
                  label={{
                    value: `C₀ = ${c0Disp} ${loadUnit}`,
                    position: 'insideTopRight',
                    fill: '#B91C1C',
                    fontSize: 10,
                  }}
                />
                {input.limitingSpeedRpm > 0 && (
                  <ReferenceLine
                    x={input.limitingSpeedRpm}
                    stroke="#B91C1C"
                    strokeDasharray="4 4"
                    label={{
                      value: `Max ${input.limitingSpeedRpm.toLocaleString()} RPM`,
                      position: 'insideTopLeft',
                      fill: '#B91C1C',
                      fontSize: 10,
                    }}
                  />
                )}
                {output.validation.valid && (
                  <ReferenceDot
                    x={input.rpm}
                    y={pDisp}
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
      }
    />
  );
}
