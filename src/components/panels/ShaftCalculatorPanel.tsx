import { useMemo } from 'react';
import {
  SHAFT_DEFLECTION_LIMITS,
  SHAFT_MATERIAL_PRESETS,
  nswc11ShaftsModel,
  type Nswc11ShaftInput,
  type ShaftApplicationKind,
  type ShaftSurfaceFinish,
} from '../../lib/models/nswc11_shafts';
import {
  cToF,
  fToC,
  hpToKw,
  inLbfToNm,
  inToMm,
  kwToHp,
  lbfToN,
  mmToIn,
  mpaToPsi,
  nToLbf,
  psiToMpa,
  roundClean,
  type UnitSystem,
} from '../../lib/units';
import type { ReferenceModelEntry, ShaftComponent } from '../../types/domain';
import { HelpTooltip, UnitInput } from '../ui/Primitives';
import { ShaftSchematicSvg } from '../ui/TechnicalSchematics';
import { InspectorAccordion, WorkbenchShell } from '../ui/WorkbenchShell';
import { FactorContributionChart, type FactorChartDatum } from './SharedModuleUI';

interface ShaftCalculatorPanelProps {
  shafts: ShaftComponent[];
  input: Nswc11ShaftInput;
  reference: ReferenceModelEntry | null;
  unitSystem: UnitSystem;
  onChangeInput: (next: Nswc11ShaftInput) => void;
  onBrowseCatalogue: () => void;
  onReset: () => void;
  onSaveRun: () => void;
}

const FINISH_OPTIONS: { id: ShaftSurfaceFinish; label: string }[] = [
  { id: 'polished', label: 'Polished (1.00×)' },
  { id: 'ground', label: 'Ground (0.89×)' },
  { id: 'machined-cold-drawn', label: 'Machined / Cold Drawn' },
  { id: 'hot-rolled', label: 'Hot Rolled' },
  { id: 'forged', label: 'Forged' },
];

export function ShaftCalculatorPanel({
  shafts,
  input,
  reference,
  unitSystem,
  onChangeInput,
  onBrowseCatalogue,
  onReset,
  onSaveRun,
}: ShaftCalculatorPanelProps) {
  const output = useMemo(() => nswc11ShaftsModel.calculate(input), [input]);

  const isSi = unitSystem === 'si';
  const lenUnit = isSi ? 'mm' : 'in';
  const forceUnit = isSi ? 'N' : 'lb';
  const powerUnit = isSi ? 'kW' : 'hp';
  const stressUnit = isSi ? 'MPa' : 'kpsi';
  const tempUnit = isSi ? '°C' : '°F';

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    return [
      { shortLabel: 'Finish', symbolBase: 'C', symbolSub: 'f', value: Number(f.Cf.toFixed(4)) },
      { shortLabel: 'Temp', symbolBase: 'C', symbolSub: 'T', value: Number(f.CT.toFixed(4)) },
      { shortLabel: 'Defl.', symbolBase: 'C', symbolSub: 'DY', value: Number(f.CDY.toFixed(4)) },
      { shortLabel: 'Fillet', symbolBase: 'C', symbolSub: 'SC,R', value: Number(f.CSCR.toFixed(4)) },
      { shortLabel: 'Groove', symbolBase: 'C', symbolSub: 'SC,G', value: Number(f.CSCG.toFixed(4)) },
      { shortLabel: 'Total K', symbolBase: 'C', symbolSub: 'SC', value: Number(f.CSC.toFixed(4)) },
    ];
  }, [output.factors]);

  const matchedCatalogueId = useMemo(() => {
    const match = shafts.find(
      (s) =>
        s.designation === input.designation &&
        s.surfaceFinish === input.surfaceFinish &&
        Math.abs(mmToIn(s.smallDiameterMm) - input.smallDiameterIn) < 1e-3 &&
        Math.abs(mmToIn(s.largeDiameterMm) - input.largeDiameterIn) < 1e-3 &&
        Math.abs(kwToHp(s.powerKw) - input.transmittedHp) < 0.05 &&
        s.rpm === input.rpm
    );
    return match ? match.id : 'custom';
  }, [shafts, input]);

  const matchedMaterialName = useMemo(() => {
    const mat = SHAFT_MATERIAL_PRESETS.find(
      (m) =>
        Math.abs(m.tensileStrengthKpsi - input.tensileStrengthKpsi) < 0.5 &&
        Math.abs(m.modulusElasticityMpsi - input.modulusElasticityMpsi) < 0.2
    );
    return mat ? mat.name : 'custom';
  }, [input.tensileStrengthKpsi, input.modulusElasticityMpsi]);

  const handleLoadPreset = (id: string) => {
    if (id === 'custom') return;
    const s = shafts.find((item) => item.id === id);
    if (!s) return;
    onChangeInput({
      ...input,
      designation: s.designation,
      materialName: s.materialName,
      surfaceFinish: s.surfaceFinish,
      applicationKind: s.applicationKind,
      tensileStrengthKpsi: s.tensileStrengthKpsi,
      modulusElasticityMpsi: s.modulusElasticityMpsi,
      designCycles: s.designCycles,
      transmittedHp: kwToHp(s.powerKw),
      rpm: s.rpm,
      radialLoadLb: nToLbf(s.radialLoadN),
      allowableDeflectionIn: mmToIn(s.allowableDeflectionMm),
      primaryLengthIn: mmToIn(s.primaryLengthMm),
      smallDiameterIn: mmToIn(s.smallDiameterMm),
      shoulderLengthIn: mmToIn(s.shoulderLengthMm),
      largeDiameterIn: mmToIn(s.largeDiameterMm),
      filletRadiusIn: mmToIn(s.filletRadiusMm),
      operatingTempF: s.operatingTempF,
      hasGrooves: false,
    });
  };

  const mttfYears = Number.isFinite(output.impliedMeanHours) ? output.impliedMeanHours / 8760 : 0;
  const shearStressDisplay = Number.isFinite(output.torsionalShearStressPsi)
    ? isSi
      ? `${roundClean(psiToMpa(output.torsionalShearStressPsi), 1)} MPa`
      : `${roundClean(output.torsionalShearStressPsi / 1000, 2)} kpsi`
    : '—';
  const deflPctText =
    Number.isFinite(output.cantileverDeflectionIn) && input.allowableDeflectionIn > 0
      ? `${Math.round((output.cantileverDeflectionIn / input.allowableDeflectionIn) * 100)}%`
      : '—';
  const shaftTelemetry = `${input.rpm.toLocaleString()} RPM · Stress Factor ${output.factors.CSC.toFixed(
    2
  )}× · Defl ${deflPctText} Lim`;

  return (
    <WorkbenchShell
      presetSelectSlot={
        <select
          value={matchedCatalogueId}
          onChange={(e) => handleLoadPreset(e.target.value)}
          className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
        >
          {shafts.map((s) => (
            <option key={s.id} value={s.id}>
              [{s.applicationTag}] {s.designation} —{' '}
              {isSi
                ? `${s.smallDiameterMm} mm, ${s.powerKw} kW`
                : `${roundClean(mmToIn(s.smallDiameterMm), 2)} in, ${roundClean(
                    kwToHp(s.powerKw),
                    1
                  )} hp`}{' '}
              @ {s.rpm} RPM
            </option>
          ))}
          {matchedCatalogueId === 'custom' && (
            <option value="custom">Custom / Modified Shaft Geometry</option>
          )}
        </select>
      }
      onBrowseCatalogue={onBrowseCatalogue}
      onReset={onReset}
      onSaveRun={onSaveRun}
      accordionsSlot={
        <>
          <InspectorAccordion
            title="Material & Finish"
            summary={`${input.surfaceFinish} · TS ${roundClean(
              isSi ? psiToMpa(input.tensileStrengthKpsi * 1000) : input.tensileStrengthKpsi,
              0
            )} ${stressUnit}`}
            defaultOpen={true}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Material (Table 20-5)
                </label>
                <select
                  value={matchedMaterialName}
                  onChange={(e) => {
                    const mat = SHAFT_MATERIAL_PRESETS.find((m) => m.name === e.target.value);
                    if (mat) {
                      onChangeInput({
                        ...input,
                        materialName: mat.name,
                        tensileStrengthKpsi: mat.tensileStrengthKpsi,
                        modulusElasticityMpsi: mat.modulusElasticityMpsi,
                      });
                    }
                  }}
                  className="w-full rounded border border-[#D1D5DB] bg-white px-2 py-1.5 text-xs font-medium"
                >
                  {SHAFT_MATERIAL_PRESETS.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                  {matchedMaterialName === 'custom' && (
                    <option value="custom">Custom Shaft Alloy</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Finish (C<sub>f</sub>)
                </label>
                <select
                  value={input.surfaceFinish}
                  onChange={(e) =>
                    onChangeInput({
                      ...input,
                      surfaceFinish: e.target.value as ShaftSurfaceFinish,
                    })
                  }
                  className="w-full rounded border border-[#D1D5DB] bg-white px-2 py-1.5 text-xs font-medium"
                >
                  {FINISH_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <UnitInput
                label={
                  <>
                    Tensile T<sub>S</sub>
                  </>
                }
                value={
                  isSi
                    ? roundClean(psiToMpa(input.tensileStrengthKpsi * 1000), 0)
                    : roundClean(input.tensileStrengthKpsi, 1)
                }
                onChange={(v) =>
                  onChangeInput({
                    ...input,
                    tensileStrengthKpsi: isSi ? mpaToPsi(v) / 1000 : v,
                  })
                }
                unit={stressUnit}
                step={isSi ? 20 : 5}
                tooltip="Ultimate tensile strength (20–240 kpsi per Table 20-5)."
              />
              <UnitInput
                label="Modulus E"
                value={
                  isSi
                    ? roundClean(psiToMpa(input.modulusElasticityMpsi * 1e6) / 1000, 1)
                    : roundClean(input.modulusElasticityMpsi, 1)
                }
                onChange={(v) =>
                  onChangeInput({
                    ...input,
                    modulusElasticityMpsi: isSi ? mpaToPsi(v * 1000) / 1e6 : v,
                  })
                }
                unit={isSi ? 'GPa' : 'Mpsi'}
                step={isSi ? 5 : 0.5}
                tooltip="Elastic modulus governing bending stiffness in Eq. (20-8)."
              />
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Geometry & Stress Raisers"
            summary={`d=${roundClean(
              isSi ? inToMm(input.smallDiameterIn) : input.smallDiameterIn,
              1
            )} · D=${roundClean(
              isSi ? inToMm(input.largeDiameterIn) : input.largeDiameterIn,
              1
            )} ${lenUnit}`}
            defaultOpen={true}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Small Dia d"
                value={
                  isSi
                    ? roundClean(inToMm(input.smallDiameterIn), 2)
                    : roundClean(input.smallDiameterIn, 3)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, smallDiameterIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 1 : 0.05}
                tooltip="Primary journal diameter d governing shear stress Ss and Eq. (20-10)."
              />
              <UnitInput
                label="Shoulder Dia D"
                value={
                  isSi
                    ? roundClean(inToMm(input.largeDiameterIn), 2)
                    : roundClean(input.largeDiameterIn, 3)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, largeDiameterIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 1 : 0.05}
                tooltip="Stepped shoulder diameter D >= d."
              />
              <UnitInput
                label="Primary Span L₁"
                value={
                  isSi
                    ? roundClean(inToMm(input.primaryLengthIn), 1)
                    : roundClean(input.primaryLengthIn, 2)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, primaryLengthIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 5 : 0.25}
              />
              <UnitInput
                label="Shoulder Span L₂"
                value={
                  isSi
                    ? roundClean(inToMm(input.shoulderLengthIn), 1)
                    : roundClean(input.shoulderLengthIn, 2)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, shoulderLengthIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 5 : 0.25}
              />
              <UnitInput
                label="Fillet Radius r"
                value={
                  isSi
                    ? roundClean(inToMm(input.filletRadiusIn), 2)
                    : roundClean(input.filletRadiusIn, 3)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, filletRadiusIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 0.5 : 0.02}
              />
              <UnitInput
                label="Endurance N"
                value={roundClean(input.designCycles / 1e6, 1)}
                onChange={(v) => onChangeInput({ ...input, designCycles: v * 1e6 })}
                unit="M cyc"
                step={100}
                min={1}
              />
            </div>

            <div className="bg-[#F9FAFB] rounded border border-[#D1D5DB] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.hasGrooves}
                    onChange={(e) => onChangeInput({ ...input, hasGrooves: e.target.checked })}
                    className="rounded border-[#D1D5DB] text-[#1D4ED8]"
                  />
                  <span>
                    Grooves (C<sub>SC,G</sub>)
                  </span>
                  <HelpTooltip text="Interpolates Table 20-4 from h/D and h/r when retaining/oil grooves exist." />
                </label>
                <span className="font-mono text-xs font-semibold text-[#0F172A]">
                  {output.factors.CSCG.toFixed(2)}×
                </span>
              </div>
              {input.hasGrooves && (
                <div className="grid grid-cols-2 gap-2.5">
                  <UnitInput
                    label="Depth h"
                    value={
                      isSi
                        ? roundClean(inToMm(input.grooveDepthIn), 2)
                        : roundClean(input.grooveDepthIn, 3)
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, grooveDepthIn: isSi ? mmToIn(v) : v })
                    }
                    unit={lenUnit}
                    step={isSi ? 0.2 : 0.01}
                  />
                  <UnitInput
                    label="Root r"
                    value={
                      isSi
                        ? roundClean(inToMm(input.grooveRadiusIn), 2)
                        : roundClean(input.grooveRadiusIn, 3)
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, grooveRadiusIn: isSi ? mmToIn(v) : v })
                    }
                    unit={lenUnit}
                    step={isSi ? 0.2 : 0.01}
                  />
                </div>
              )}
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Operating Duty & Deflection"
            summary={`${roundClean(
              isSi ? hpToKw(input.transmittedHp) : input.transmittedHp,
              1
            )} ${powerUnit} · ${input.rpm} RPM`}
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Power"
                value={
                  isSi
                    ? roundClean(hpToKw(input.transmittedHp), 2)
                    : roundClean(input.transmittedHp, 2)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, transmittedHp: isSi ? kwToHp(v) : v })
                }
                unit={powerUnit}
                step={isSi ? 0.5 : 1}
              />
              <UnitInput
                label="Speed n"
                value={input.rpm}
                onChange={(v) => onChangeInput({ ...input, rpm: v })}
                unit="RPM"
                step={50}
              />
              <UnitInput
                label="Radial Force F"
                value={
                  isSi
                    ? roundClean(lbfToN(input.radialLoadLb), 0)
                    : roundClean(input.radialLoadLb, 1)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, radialLoadLb: isSi ? nToLbf(v) : v })
                }
                unit={forceUnit}
                step={isSi ? 50 : 10}
              />
              <UnitInput
                label={
                  <>
                    Temp T<sub>AT</sub>
                  </>
                }
                value={isSi ? roundClean(fToC(input.operatingTempF), 1) : input.operatingTempF}
                onChange={(v) => onChangeInput({ ...input, operatingTempF: isSi ? cToF(v) : v })}
                unit={tempUnit}
                step={isSi ? 5 : 10}
              />
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Duty App (Table 20-6)
                </label>
                <select
                  value={input.applicationKind}
                  onChange={(e) => {
                    const kind = e.target.value as ShaftApplicationKind;
                    onChangeInput({
                      ...input,
                      applicationKind: kind,
                      allowableDeflectionIn: SHAFT_DEFLECTION_LIMITS[kind].allowableIn,
                    });
                  }}
                  className="w-full rounded border border-[#D1D5DB] bg-white px-2 py-1.5 text-xs font-medium"
                >
                  {Object.entries(SHAFT_DEFLECTION_LIMITS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <UnitInput
                label="Allow. Defl. b"
                value={
                  isSi
                    ? roundClean(inToMm(input.allowableDeflectionIn), 3)
                    : roundClean(input.allowableDeflectionIn, 4)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, allowableDeflectionIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 0.05 : 0.001}
              />
            </div>
          </InspectorAccordion>
        </>
      }
      metrics={[
        {
          label: (
            <>
              Hourly Rate λ<sub>SH,hr</sub>
            </>
          ),
          value: Number.isFinite(output.hourlyFailureRatePerMillionHr)
            ? `${
                output.hourlyFailureRatePerMillionHr >= 100
                  ? output.hourlyFailureRatePerMillionHr.toFixed(1)
                  : output.hourlyFailureRatePerMillionHr.toFixed(3)
              } /10⁶h`
            : '—',
          subtext: Number.isFinite(output.failureRatePerMillionCycles)
            ? `λ(SH) = ${output.failureRatePerMillionCycles.toExponential(2)} /10⁶ cyc`
            : 'Check inputs',
          statusIndicator: 'normal',
          tooltip: 'NSWC-11 Eq. (20-3) cycle failure rate converted via 60 × RPM.',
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
            : '—',
          subtext: Number.isFinite(output.impliedMeanHours)
            ? `~${mttfYears >= 100 ? mttfYears.toFixed(0) : mttfYears.toFixed(1)} yrs continuous`
            : 'Enter valid inputs',
          statusIndicator: 'normal',
          tooltip: 'Expected continuous service hours before failure (10⁶ / λ(SH,hr)).',
        },
        {
          label: (
            <>
              Shear Stress S<sub>s</sub> (d)
            </>
          ),
          value: shearStressDisplay,
          subtext: Number.isFinite(output.transmittedTorqueInLb)
            ? `T = ${
                isSi
                  ? `${roundClean(inLbfToNm(output.transmittedTorqueInLb), 1)} N·m`
                  : `${roundClean(output.transmittedTorqueInLb, 0)} in·lb`
              } · C(SC)=${output.factors.CSC.toFixed(2)}×`
            : 'Check torque',
          statusIndicator:
            output.cantileverDeflectionIn > input.allowableDeflectionIn ? 'warning' : 'normal',
          tooltip: 'Maximum torsional shear stress Ss = 16T/(πd³) from Eqs. (20-1) & (20-2).',
        },
      ]}
      engineeringSummary={
        output.validation.valid ? (
          <>
            Expected shaft MTTF is{' '}
            <strong className="text-[#0F172A]">
              {mttfYears >= 100 ? `${mttfYears.toFixed(0)} years` : `${mttfYears.toFixed(1)} years`}
            </strong>{' '}
            under {shearStressDisplay} torsional shear; dominant multiplier is{' '}
            <strong className="text-[#0F172A]">{output.dominantDriverLabel}</strong>.
          </>
        ) : (
          'Resolve invalid diameter, span, or surface-finish polynomial bounds to evaluate shaft life.'
        )
      }
      validation={output.validation}
      componentTitle={input.designation ?? 'Custom Shaft'}
      spec3D={{
        kind: 'shaft',
        telemetry: shaftTelemetry,
        params: {
          smallDiameterIn: input.smallDiameterIn,
          largeDiameterIn: input.largeDiameterIn,
          primaryLengthIn: input.primaryLengthIn,
          shoulderLengthIn: input.shoulderLengthIn,
          filletRadiusIn: input.filletRadiusIn,
          hasGrooves: input.hasGrooves,
          rpm: input.rpm,
          radialLoadLb: input.radialLoadLb,
          cantileverDeflectionIn: output.cantileverDeflectionIn,
          allowableDeflectionIn: input.allowableDeflectionIn,
          torsionalShearStressPsi: output.torsionalShearStressPsi,
          stressConcentrationCSC: output.factors.CSC,
        },
      }}
      schematic2DSvg={<ShaftSchematicSvg hasGrooves={input.hasGrooves} />}
      curveTabLabel="Factor Breakdown"
      traceSteps={output.traceSteps}
      traceCopyHeader={`MECH-RELY — NSWC-11 Shaft Trace (${input.designation ?? 'Custom Shaft'})`}
      assumptions={nswc11ShaftsModel.assumptions}
      reference={reference}
      curveSlot={
        <FactorContributionChart
          title="NSWC-11 Ch. 20 Shaft Multiplying Factor Profile"
          subtitle="Comparison of finish, thermal, lateral displacement, fillet, groove & total stress-concentration multipliers"
          data={factorChartData}
        />
      }
    />
  );
}
