import { useEffect, useMemo, useState } from 'react';
import {
  SEAL_CONTAMINANT_PRESETS,
  SEAL_FLUID_PRESETS,
  SEAL_MATERIAL_PRESETS,
  nswc11SealsModel,
  type Nswc11SealInput,
  type SealCategory,
} from '../../lib/models/nswc11_seals';
import {
  cToF,
  fToC,
  gpmToLpm,
  in3MinToMlMin,
  inToMm,
  lpmToGpm,
  microInToMicroM,
  microMToMicroIn,
  mlMinToIn3Min,
  mmToIn,
  mpaToPsi,
  psiToMpa,
  pvImpToSi,
  pvSiToImp,
  roundClean,
  viscImpToPaS,
  viscPaSToImp,
  type UnitSystem,
} from '../../lib/units';
import type { ReferenceModelEntry, SealComponent } from '../../types/domain';
import { UnitInput } from '../ui/Primitives';
import { SealSchematicSvg } from '../ui/TechnicalSchematics';
import { InspectorAccordion, WorkbenchShell } from '../ui/WorkbenchShell';
import { FactorContributionChart, type FactorChartDatum } from './SharedModuleUI';

interface SealCalculatorPanelProps {
  seals: SealComponent[];
  input: Nswc11SealInput;
  reference: ReferenceModelEntry | null;
  unitSystem: UnitSystem;
  onChangeInput: (next: Nswc11SealInput) => void;
  onBrowseCatalogue: () => void;
  onReset: () => void;
  onSaveRun: () => void;
}

const SEAL_CATEGORIES: { id: SealCategory; label: string }[] = [
  { id: 'static-circular', label: 'Static Circular Seal / O-Ring (Eq. 3-7)' },
  { id: 'static-gasket', label: 'Static Flat Gasket (Eq. 3-7)' },
  { id: 'dynamic', label: 'Dynamic Seal (Eq. 3-14)' },
  { id: 'mechanical', label: 'Balanced Mechanical Seal (Eq. 3-16)' },
];

export function SealCalculatorPanel({
  seals,
  input,
  reference,
  unitSystem,
  onChangeInput,
  onBrowseCatalogue,
  onReset,
  onSaveRun,
}: SealCalculatorPanelProps) {
  const [selectedFluid, setSelectedFluid] = useState<string>('MIL-H-83282');
  const [useFluidLookup, setUseFluidLookup] = useState<boolean>(
    input.cNuOverride !== undefined
  );

  useEffect(() => {
    setUseFluidLookup(input.cNuOverride !== undefined);
  }, [input.cNuOverride]);

  const output = useMemo(() => nswc11SealsModel.calculate(input), [input]);

  const isSi = unitSystem === 'si';
  const lenUnit = isSi ? 'mm' : 'in';
  const pressUnit = isSi ? 'MPa' : 'psi';
  const tempUnit = isSi ? '°C' : '°F';
  const leakUnit = isSi ? 'mL/min' : 'in³/m';
  const finishUnit = isSi ? 'µm' : 'µin';
  const flowUnit = isSi ? 'L/min' : 'GPM';
  const viscUnit = isSi ? 'Pa·s' : 'lbf·m/in²';
  const pvUnit = isSi ? 'MPa·m/s' : 'psi·fpm';

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    return [
      { shortLabel: 'Pressure', symbolBase: 'C', symbolSub: 'P', value: Number(f.CP.toFixed(4)) },
      { shortLabel: 'Leakage', symbolBase: 'C', symbolSub: 'Q', value: Number(f.CQ.toFixed(4)) },
      { shortLabel: 'Size', symbolBase: 'C', symbolSub: 'DL', value: Number(f.CDL.toFixed(4)) },
      { shortLabel: 'Contact', symbolBase: 'C', symbolSub: 'H', value: Number(f.CH.toFixed(4)) },
      { shortLabel: 'Finish', symbolBase: 'C', symbolSub: 'F', value: Number(f.CF.toFixed(4)) },
      { shortLabel: 'Viscosity', symbolBase: 'C', symbolSub: 'ν', value: Number(f.CV.toFixed(4)) },
      { shortLabel: 'Thermal', symbolBase: 'C', symbolSub: 'T', value: Number(f.CT.toFixed(4)) },
      { shortLabel: 'Contam.', symbolBase: 'C', symbolSub: 'N', value: Number(f.CN.toFixed(4)) },
      { shortLabel: 'PV Duty', symbolBase: 'C', symbolSub: 'PV', value: Number(f.CPV.toFixed(4)) },
    ];
  }, [output.factors]);

  const matchedCatalogueId = useMemo(() => {
    const match = seals.find((s) => {
      const targetDia = s.innerDiameterIn ?? s.shaftDiameterIn;
      return (
        s.designation === input.designation &&
        Math.abs(s.pressureDiffPsi - input.pressureDiffPsi) < 1 &&
        Math.abs(s.ratedTempF - input.ratedTempF) < 1 &&
        Math.abs(s.surfaceFinishMicroIn - input.surfaceFinishMicroIn) < 0.5 &&
        (targetDia === undefined || Math.abs(targetDia - input.sealInnerDiameterIn) < 1e-3) &&
        (s.allowableLeakageIn3Min === undefined ||
          Math.abs(s.allowableLeakageIn3Min - input.allowableLeakageIn3Min) < 1e-4) &&
        s.pvLimitPsiFpm === input.pvLimitPsiFpm
      );
    });
    return match ? match.id : 'custom';
  }, [seals, input]);

  const matchedMaterialName = useMemo(() => {
    const mat = SEAL_MATERIAL_PRESETS.find((m) => m.ratedTempF === input.ratedTempF);
    return mat ? mat.name : 'custom';
  }, [input.ratedTempF]);

  const handleLoadCatalogPreset = (id: string) => {
    if (id === 'custom') return;
    const s = seals.find((item) => item.id === id);
    if (!s) return;
    const cat: SealCategory =
      s.referenceModelId === 'seals-mechanical' ? 'mechanical' : 'static-circular';
    onChangeInput({
      ...input,
      designation: s.designation,
      sealCategory: cat,
      ratedTempF: s.ratedTempF,
      sealInnerDiameterIn: s.innerDiameterIn ?? s.shaftDiameterIn ?? input.sealInnerDiameterIn,
      pressureDiffPsi: s.pressureDiffPsi,
      surfaceFinishMicroIn: s.surfaceFinishMicroIn,
      allowableLeakageIn3Min: s.allowableLeakageIn3Min ?? input.allowableLeakageIn3Min,
      unbalanceFactorK: s.balanceFactorK ?? 0.4,
      pvLimitPsiFpm: s.pvLimitPsiFpm,
    });
  };

  const fluidTemps = SEAL_FLUID_PRESETS[selectedFluid] ?? [];
  const mttfYears = Number.isFinite(output.impliedMeanHours) ? output.impliedMeanHours / 8760 : 0;
  const topDriver = [...factorChartData].sort((a, b) => b.value - a.value)[0];
  const sealTelemetry = `ΔP ${
    isSi ? `${roundClean(psiToMpa(input.pressureDiffPsi), 1)} MPa` : `${input.pressureDiffPsi} psi`
  } · T ${
    isSi ? `${roundClean(fToC(input.operatingTempF), 0)}°C` : `${input.operatingTempF}°F`
  } · λ ${output.failureRatePerMillionHours.toFixed(3)} /10⁶h`;

  return (
    <WorkbenchShell
      presetSelectSlot={
        <select
          value={matchedCatalogueId}
          onChange={(e) => handleLoadCatalogPreset(e.target.value)}
          className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
        >
          {seals.map((s) => (
            <option key={s.id} value={s.id}>
              {s.designation} ({s.subType} · ΔP ={' '}
              {isSi
                ? `${roundClean(psiToMpa(s.pressureDiffPsi), 1)} MPa`
                : `${s.pressureDiffPsi} psi`}
              )
            </option>
          ))}
          {matchedCatalogueId === 'custom' && (
            <option value="custom">Custom / Modified Seal Duty</option>
          )}
        </select>
      }
      onBrowseCatalogue={onBrowseCatalogue}
      onReset={onReset}
      onSaveRun={onSaveRun}
      accordionsSlot={
        <>
          <InspectorAccordion
            title="Geometry & Finish"
            summary={`${input.sealCategory} · f=${
              isSi
                ? `${roundClean(microInToMicroM(input.surfaceFinishMicroIn), 3)} µm`
                : `${roundClean(input.surfaceFinishMicroIn, 1)} µin`
            }`}
            defaultOpen={true}
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Seal Category</label>
              <select
                value={input.sealCategory}
                onChange={(e) =>
                  onChangeInput({ ...input, sealCategory: e.target.value as SealCategory })
                }
                className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium focus:border-[#1D4ED8] focus:outline-none"
              >
                {SEAL_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {input.sealCategory === 'static-gasket' ? (
                <>
                  <UnitInput
                    label="Gasket Length L"
                    value={isSi ? roundClean(inToMm(input.gasketLengthIn), 1) : input.gasketLengthIn}
                    onChange={(v) =>
                      onChangeInput({ ...input, gasketLengthIn: isSi ? mmToIn(v) : v })
                    }
                    unit={lenUnit}
                    step={isSi ? 5 : 0.5}
                  />
                  <UnitInput
                    label="Gasket Width w"
                    value={isSi ? roundClean(inToMm(input.gasketWidthIn), 1) : input.gasketWidthIn}
                    onChange={(v) =>
                      onChangeInput({ ...input, gasketWidthIn: isSi ? mmToIn(v) : v })
                    }
                    unit={lenUnit}
                    step={isSi ? 1 : 0.05}
                  />
                </>
              ) : (
                <UnitInput
                  label={
                    <>
                      Seal Dia D<sub>SL</sub> / d
                    </>
                  }
                  value={
                    isSi
                      ? roundClean(inToMm(input.sealInnerDiameterIn), 2)
                      : roundClean(input.sealInnerDiameterIn, 3)
                  }
                  onChange={(v) =>
                    onChangeInput({ ...input, sealInnerDiameterIn: isSi ? mmToIn(v) : v })
                  }
                  unit={lenUnit}
                  step={isSi ? 2 : 0.1}
                />
              )}

              <UnitInput
                label="Surface Finish f"
                value={
                  isSi
                    ? roundClean(microInToMicroM(input.surfaceFinishMicroIn), 3)
                    : roundClean(input.surfaceFinishMicroIn, 1)
                }
                onChange={(v) =>
                  onChangeInput({
                    ...input,
                    surfaceFinishMicroIn: isSi ? microMToMicroIn(v) : v,
                  })
                }
                unit={finishUnit}
                step={isSi ? 0.05 : 2}
                min={isSi ? 0.02 : 1}
              />
              <UnitInput
                label="Meyer Hardness M"
                value={
                  isSi
                    ? roundClean(psiToMpa(input.meyerHardnessPsi), 2)
                    : roundClean(input.meyerHardnessPsi, 1)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, meyerHardnessPsi: isSi ? mpaToPsi(v) : v })
                }
                unit={pressUnit}
                step={isSi ? 0.5 : 50}
              />
              <UnitInput
                label="Contact Stress C"
                value={
                  isSi
                    ? roundClean(psiToMpa(input.contactStressPsi), 2)
                    : roundClean(input.contactStressPsi, 1)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, contactStressPsi: isSi ? mpaToPsi(v) : v })
                }
                unit={pressUnit}
                step={isSi ? 0.5 : 50}
              />
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Operating Duty & PV"
            summary={`ΔP=${isSi ? roundClean(psiToMpa(input.pressureDiffPsi), 1) + ' MPa' : input.pressureDiffPsi + ' psi'}`}
            defaultOpen={true}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Pressure ΔP"
                value={isSi ? roundClean(psiToMpa(input.pressureDiffPsi), 2) : input.pressureDiffPsi}
                onChange={(v) =>
                  onChangeInput({ ...input, pressureDiffPsi: isSi ? mpaToPsi(v) : v })
                }
                unit={pressUnit}
                step={isSi ? 0.5 : 50}
                min={0}
              />
              <UnitInput
                label={
                  <>
                    Allow. Leak Q<sub>f</sub>
                  </>
                }
                value={
                  isSi
                    ? roundClean(in3MinToMlMin(input.allowableLeakageIn3Min), 3)
                    : roundClean(input.allowableLeakageIn3Min, 4)
                }
                onChange={(v) =>
                  onChangeInput({
                    ...input,
                    allowableLeakageIn3Min: isSi ? mlMinToIn3Min(v) : v,
                  })
                }
                unit={leakUnit}
                step={isSi ? 0.05 : 0.005}
                min={0}
              />
              {(input.sealCategory === 'dynamic' || input.sealCategory === 'mechanical') && (
                <>
                  <UnitInput
                    label="Speed V"
                    value={input.rotationalSpeedRpm}
                    onChange={(v) => onChangeInput({ ...input, rotationalSpeedRpm: v })}
                    unit="RPM"
                    step={100}
                    min={0}
                  />
                  <UnitInput
                    label={
                      <>
                        Linear V<sub>lin</sub>
                      </>
                    }
                    value={
                      isSi
                        ? roundClean(input.surfaceSpeedFpm * 0.00508, 3)
                        : roundClean(input.surfaceSpeedFpm, 1)
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, surfaceSpeedFpm: isSi ? v / 0.00508 : v })
                    }
                    unit={isSi ? 'm/s' : 'ft/min'}
                    step={isSi ? 0.1 : 10}
                    min={0}
                    tooltip="Used when rotational RPM = 0 (reciprocating linear seal duty: PV = ΔP · V_lin · k)."
                  />
                  <UnitInput
                    label={
                      <>
                        Design PV<sub>DS</sub>
                      </>
                    }
                    value={
                      isSi
                        ? roundClean(pvImpToSi(input.designPvPsiFpm), 3)
                        : Math.round(input.designPvPsiFpm)
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, designPvPsiFpm: isSi ? pvSiToImp(v) : v })
                    }
                    unit={pvUnit}
                    step={isSi ? 0.5 : 5000}
                    min={isSi ? 0.01 : 100}
                  />
                  <UnitInput
                    label="Unbalance k"
                    value={roundClean(input.unbalanceFactorK, 3)}
                    onChange={(v) => onChangeInput({ ...input, unbalanceFactorK: v })}
                    unit="ratio"
                    step={0.05}
                    min={0.4}
                    max={1.0}
                    tooltip="Seal balance / unbalance factor k (0.4 balanced – 1.0 unbalanced)."
                  />
                </>
              )}
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Environment, Fluid & Thermal"
            summary={`To=${isSi ? roundClean(fToC(input.operatingTempF), 0) + '°C' : input.operatingTempF + '°F'} · ${input.filterSizeMicrons}µm`}
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Material T<sub>R</sub> (Table 3-5)
                </label>
                <select
                  value={matchedMaterialName}
                  onChange={(e) => {
                    const m = SEAL_MATERIAL_PRESETS.find((item) => item.name === e.target.value);
                    if (m) onChangeInput({ ...input, ratedTempF: m.ratedTempF });
                  }}
                  className="w-full rounded border border-[#D1D5DB] bg-white px-2 py-1.5 text-xs font-medium"
                >
                  {SEAL_MATERIAL_PRESETS.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name} ({isSi ? `${Math.round(fToC(m.ratedTempF))}°C` : `${m.ratedTempF}°F`})
                    </option>
                  ))}
                  {matchedMaterialName === 'custom' && (
                    <option value="custom">Custom Rated Temp</option>
                  )}
                </select>
              </div>
              <UnitInput
                label={
                  <>
                    Op. Temp T<sub>O</sub>
                  </>
                }
                value={isSi ? roundClean(fToC(input.operatingTempF), 1) : input.operatingTempF}
                onChange={(v) => onChangeInput({ ...input, operatingTempF: isSi ? cToF(v) : v })}
                unit={tempUnit}
                step={isSi ? 2 : 5}
              />
            </div>

            <div className="bg-[#F9FAFB] rounded border border-[#D1D5DB] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useFluidLookup}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setUseFluidLookup(next);
                      onChangeInput({
                        ...input,
                        cNuOverride: next ? fluidTemps[1]?.cNu ?? 1.0 : undefined,
                      });
                    }}
                    className="rounded border-[#D1D5DB] text-[#1D4ED8]"
                  />
                  <span>
                    Table 3-3 Fluid C<sub>ν</sub>
                  </span>
                </label>
                <span className="font-mono text-xs font-bold text-[#0F172A]">
                  {output.factors.CV.toFixed(4)}
                </span>
              </div>
              {useFluidLookup ? (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selectedFluid}
                    onChange={(e) => {
                      const f = e.target.value;
                      setSelectedFluid(f);
                      const first = SEAL_FLUID_PRESETS[f]?.[1] ?? SEAL_FLUID_PRESETS[f]?.[0];
                      if (first) onChangeInput({ ...input, cNuOverride: first.cNu });
                    }}
                    className="rounded border border-[#D1D5DB] bg-white px-2 py-1 text-xs"
                  >
                    {Object.keys(SEAL_FLUID_PRESETS).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    value={input.cNuOverride ?? ''}
                    onChange={(e) =>
                      onChangeInput({ ...input, cNuOverride: Number(e.target.value) })
                    }
                    className="rounded border border-[#D1D5DB] bg-white px-2 py-1 text-xs font-mono"
                  >
                    {fluidTemps.map((pt) => (
                      <option key={pt.tempF} value={pt.cNu}>
                        {isSi ? `${Math.round(fToC(pt.tempF))}°C` : `${pt.tempF}°F`} → {pt.cNu}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <UnitInput
                  label="Viscosity ν"
                  value={
                    isSi
                      ? roundClean(viscImpToPaS(input.fluidViscosityLbMinIn2), 4)
                      : input.fluidViscosityLbMinIn2
                  }
                  onChange={(v) =>
                    onChangeInput({
                      ...input,
                      fluidViscosityLbMinIn2: isSi ? viscPaSToImp(v) : v,
                    })
                  }
                  unit={viscUnit}
                  step={isSi ? 0.005 : 1e-8}
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label={
                  <>
                    Filter Size C<sub>o</sub>
                  </>
                }
                value={input.filterSizeMicrons}
                onChange={(v) => onChangeInput({ ...input, filterSizeMicrons: v })}
                unit="µm"
                step={1}
                min={1}
              />
              <UnitInput
                label="Flow Rate FR"
                value={isSi ? roundClean(gpmToLpm(input.flowRateGpm), 2) : input.flowRateGpm}
                onChange={(v) => onChangeInput({ ...input, flowRateGpm: isSi ? lpmToGpm(v) : v })}
                unit={flowUnit}
                step={isSi ? 2 : 1}
                min={0}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Particle Factor N<sub>10</sub> (Table 3-4)
              </label>
              <select
                value={input.particleFactorN10}
                onChange={(e) =>
                  onChangeInput({ ...input, particleFactorN10: Number(e.target.value) })
                }
                className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
              >
                {SEAL_CONTAMINANT_PRESETS.map((c) => (
                  <option key={c.name} value={c.n10}>
                    {c.name} — N₁₀ = {c.n10}
                  </option>
                ))}
              </select>
            </div>
          </InspectorAccordion>
        </>
      }
      metrics={[
        {
          label: (
            <>
              Failure Rate λ<sub>SE</sub>
            </>
          ),
          value: `${
            output.failureRatePerMillionHours < 0.01 && output.failureRatePerMillionHours > 0
              ? output.failureRatePerMillionHours.toExponential(2)
              : output.failureRatePerMillionHours.toFixed(3)
          } /10⁶h`,
          subtext: (
            <>
              λ<sub>SE,B</sub> = {output.baseFailureRateLambdaB}
            </>
          ),
          statusIndicator: 'normal',
          tooltip: 'Predicted seal failure rate per million operating hours (NSWC-11 Ch. 3).',
        },
        {
          label: 'Implied Mean Life (MTTF)',
          value: Number.isFinite(output.impliedMeanHours)
            ? `${
                output.impliedMeanHours >= 1_000_000
                  ? `${(output.impliedMeanHours / 1e6).toFixed(2)}M`
                  : output.impliedMeanHours.toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })
              } hrs`
            : '∞ hrs',
          subtext: Number.isFinite(output.impliedMeanHours)
            ? `~${mttfYears >= 100 ? mttfYears.toFixed(0) : mttfYears.toFixed(1)} yrs continuous`
            : 'Zero predicted failure rate',
          statusIndicator: 'normal',
          tooltip: 'Expected continuous seal life hours before allowable leakage is exceeded.',
        },
        {
          label: 'Operating PV Factor',
          value: isSi
            ? `${roundClean(pvImpToSi(output.operatingPvPsiFpm), 2)} MPa·m/s`
            : `${Math.round(output.operatingPvPsiFpm).toLocaleString()} psi·fpm`,
          subtext: input.pvLimitPsiFpm
            ? isSi
              ? `Limit ${roundClean(pvImpToSi(input.pvLimitPsiFpm), 2)} MPa·m/s`
              : `Limit ${input.pvLimitPsiFpm.toLocaleString()} psi·fpm`
            : 'Contact pressure × sliding speed',
          statusIndicator:
            input.pvLimitPsiFpm && output.operatingPvPsiFpm > input.pvLimitPsiFpm
              ? 'critical'
              : 'normal',
          tooltip: 'Face pressure × sliding speed thermal limit metric for dynamic/mechanical seals.',
        },
      ]}
      engineeringSummary={
        <>
          Predicted seal MTTF is{' '}
          <strong className="text-[#0F172A]">
            {Number.isFinite(mttfYears)
              ? `~${mttfYears >= 100 ? mttfYears.toFixed(0) : mttfYears.toFixed(1)} years`
              : 'infinite'}
          </strong>
          ; largest failure multiplier is{' '}
          <strong className="text-[#0F172A]">
            {topDriver?.shortLabel ?? 'Baseline'} ({topDriver?.value.toFixed(2) ?? '1.00'}×)
          </strong>
          .
        </>
      }
      validation={output.validation}
      componentTitle={input.designation ?? input.sealCategory}
      spec3D={{
        kind: 'seal',
        telemetry: sealTelemetry,
        params: {
          sealCategory: input.sealCategory,
          sealInnerDiameterIn: input.sealInnerDiameterIn,
          gasketLengthIn: input.gasketLengthIn,
          gasketWidthIn: input.gasketWidthIn,
          pressureDiffPsi: input.pressureDiffPsi,
          rotationalSpeedRpm: input.rotationalSpeedRpm,
          operatingTempF: input.operatingTempF,
          ratedTempF: input.ratedTempF,
          operatingPvPsiFpm: output.operatingPvPsiFpm,
          pvLimitPsiFpm: input.pvLimitPsiFpm,
          failureRatePerMillionHours: output.failureRatePerMillionHours,
        },
      }}
      schematic2DSvg={<SealSchematicSvg category={input.sealCategory} />}
      curveTabLabel="Factor Breakdown"
      traceSteps={output.traceSteps}
      traceCopyHeader={`MECH-RELY — NSWC-11 Seal Trace (${input.designation ?? input.sealCategory})`}
      assumptions={nswc11SealsModel.assumptions}
      reference={reference}
      curveSlot={
        <FactorContributionChart
          title="NSWC-11 Ch. 3 Seal Multiplying Factor Profile"
          subtitle="Comparison of pressure, leakage, geometry, finish, viscosity, thermal, contamination & PV multipliers"
          data={factorChartData}
        />
      }
    />
  );
}
