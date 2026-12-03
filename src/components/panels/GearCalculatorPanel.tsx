import { useEffect, useMemo, useState } from 'react';
import {
  AGMA_SERVICE_FACTOR_TABLE,
  nswc11GearsModel,
  type GearModelKind,
  type Nswc11GearInput,
} from '../../lib/models/nswc11_gears';
import {
  cToF,
  fToC,
  inLbfToNm,
  inToMm,
  lbfToN,
  mmToIn,
  mpaToPsi,
  nToLbf,
  nmToInLbf,
  psiToMpa,
  roundClean,
  viscImpToPaS,
  viscPaSToImp,
  type UnitSystem,
} from '../../lib/units';
import type { GearComponent, ReferenceModelEntry } from '../../types/domain';
import { SegmentedControl, UnitInput } from '../ui/Primitives';
import { GearSchematicSvg } from '../ui/TechnicalSchematics';
import { InspectorAccordion, WorkbenchShell } from '../ui/WorkbenchShell';
import { FactorContributionChart, type FactorChartDatum } from './SharedModuleUI';

interface GearCalculatorPanelProps {
  gears: GearComponent[];
  input: Nswc11GearInput;
  reference: ReferenceModelEntry | null;
  unitSystem: UnitSystem;
  onChangeInput: (next: Nswc11GearInput) => void;
  onBrowseCatalogue: () => void;
  onReset: () => void;
  onSaveRun: () => void;
}

type ShockClass = 'uniform' | 'medium-shock' | 'heavy-shock';

export function GearCalculatorPanel({
  gears,
  input,
  reference,
  unitSystem,
  onChangeInput,
  onBrowseCatalogue,
  onReset,
  onSaveRun,
}: GearCalculatorPanelProps) {
  const [primeMover, setPrimeMover] = useState<ShockClass>('uniform');
  const [drivenLoad, setDrivenLoad] = useState<ShockClass>('medium-shock');

  useEffect(() => {
    const shockOrder: ShockClass[] = ['uniform', 'medium-shock', 'heavy-shock'];
    for (const pm of shockOrder) {
      for (const dl of shockOrder) {
        if (Math.abs(AGMA_SERVICE_FACTOR_TABLE[pm][dl] - input.agmaServiceFactorCGV) < 1e-4) {
          setPrimeMover(pm);
          setDrivenLoad(dl);
          return;
        }
      }
    }
  }, [input.agmaServiceFactorCGV]);

  const output = useMemo(() => nswc11GearsModel.calculate(input), [input]);

  const isSi = unitSystem === 'si';
  const lenUnit = isSi ? 'mm' : 'in';
  const forceUnit = isSi ? 'N' : 'lbs';
  const torqueUnit = isSi ? 'N·m' : 'in·lb';
  const stressUnit = isSi ? 'MPa' : 'psi';
  const tempUnit = isSi ? '°C' : '°F';
  const viscUnit = isSi ? 'Pa·s' : 'lbf·m/in²';

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    const items: {
      shortLabel: string;
      symbolBase: string;
      symbolSub: string;
      value: number | undefined;
    }[] = [
      { shortLabel: 'Speed', symbolBase: 'C', symbolSub: 'GS', value: f.CGS },
      { shortLabel: 'Load', symbolBase: 'C', symbolSub: 'GP', value: f.CGP },
      { shortLabel: 'Align.', symbolBase: 'C', symbolSub: 'GA', value: f.CGA },
      { shortLabel: 'Viscos.', symbolBase: 'C', symbolSub: 'GL', value: f.CGL },
      { shortLabel: 'Thermal', symbolBase: 'C', symbolSub: 'GT', value: f.CGT },
      { shortLabel: 'AGMA', symbolBase: 'C', symbolSub: 'GV', value: f.CGV },
    ];
    return items
      .filter((m) => m.value !== undefined && Number.isFinite(m.value))
      .map((m) => ({
        shortLabel: m.shortLabel,
        symbolBase: m.symbolBase,
        symbolSub: m.symbolSub,
        value: Number((m.value as number).toFixed(4)),
      }));
  }, [output.factors]);

  const matchedCatalogueId = useMemo(() => {
    const match = gears.find(
      (g) =>
        g.designation === input.designation &&
        input.modelKind === 'gear' &&
        g.designSpeedRpm === input.designSpeedRpm &&
        Math.abs(g.designLoadLbs - input.designLoadLbs) < 1 &&
        Math.abs(g.misalignmentDeg - input.misalignmentDeg) < 1e-4 &&
        Math.abs(g.agmaServiceFactor - input.agmaServiceFactorCGV) < 1e-4
    );
    return match ? match.id : 'custom';
  }, [gears, input]);

  const handleLoadCatalogPreset = (id: string) => {
    if (id === 'custom') return;
    const g = gears.find((item) => item.id === id);
    if (!g) return;
    onChangeInput({
      ...input,
      designation: g.designation,
      modelKind: 'gear',
      designSpeedRpm: g.designSpeedRpm,
      operatingSpeedRpm: Math.round(g.designSpeedRpm * 0.8),
      designLoadLbs: g.designLoadLbs,
      operatingLoadLbs: Math.round(g.designLoadLbs * 0.6),
      misalignmentDeg: g.misalignmentDeg,
      agmaServiceFactorCGV: g.agmaServiceFactor,
    });
  };

  const handleAgmaMatrix = (pm: ShockClass, dl: ShockClass) => {
    setPrimeMover(pm);
    setDrivenLoad(dl);
    onChangeInput({
      ...input,
      agmaServiceFactorCGV: AGMA_SERVICE_FACTOR_TABLE[pm][dl],
    });
  };

  const mttfYears = Number.isFinite(output.impliedMeanHours) ? output.impliedMeanHours / 8760 : 0;
  const maxGearFactor = Math.max(0, ...factorChartData.map((d) => d.value));
  const topDriver = [...factorChartData].sort((a, b) => b.value - a.value)[0];
  const teethPinion = input.designation?.includes('36-Tooth') ? 36 : 20;
  const gearRatio = Math.min(2.2, Math.max(1.2, input.designLoadLbs / 800));
  const teethGear = Math.round(teethPinion * gearRatio);
  const faceWidthScale = Math.min(1.6, Math.max(0.7, input.designLoadLbs / 1200));
  const gearTelemetry = `${input.operatingSpeedRpm} RPM · Load ${Math.round(
    (input.operatingLoadLbs / Math.max(1, input.designLoadLbs)) * 100
  )}% · Peak ${maxGearFactor.toFixed(2)}×`;

  return (
    <WorkbenchShell
      presetSelectSlot={
        <select
          value={matchedCatalogueId}
          onChange={(e) => handleLoadCatalogPreset(e.target.value)}
          className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
        >
          {gears.map((g) => (
            <option key={g.id} value={g.id}>
              {g.designation} ({g.subType} ·{' '}
              {isSi
                ? `${Math.round(lbfToN(g.designLoadLbs)).toLocaleString()} N`
                : `${g.designLoadLbs.toLocaleString()} lbs`}{' '}
              @ {g.designSpeedRpm} RPM)
            </option>
          ))}
          {matchedCatalogueId === 'custom' && (
            <option value="custom">Custom / Modified Gear Mesh</option>
          )}
        </select>
      }
      onBrowseCatalogue={onBrowseCatalogue}
      onReset={onReset}
      onSaveRun={onSaveRun}
      accordionsSlot={
        <>
          <InspectorAccordion
            title="Kind & Geometry"
            summary={
              input.modelKind === 'gear'
                ? `Gear Mesh · ${input.operatingSpeedRpm} RPM`
                : `Spline · Dia ${
                    isSi
                      ? `${roundClean(inToMm(input.splineDiameterIn), 1)} mm`
                      : `${input.splineDiameterIn} in`
                  }`
            }
            defaultOpen={true}
          >
            <SegmentedControl
              value={input.modelKind}
              onChange={(kind: GearModelKind) => onChangeInput({ ...input, modelKind: kind })}
              options={[
                { id: 'gear', label: 'Gear Mesh (Eq. 8-2)' },
                { id: 'spline', label: 'Spline Coupling (Eq. 8-13)' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label={
                  <>
                    Op. Speed V<sub>o</sub>
                  </>
                }
                value={input.operatingSpeedRpm}
                onChange={(v) => onChangeInput({ ...input, operatingSpeedRpm: v })}
                unit="RPM"
                step={50}
              />
              <UnitInput
                label={
                  <>
                    Design Speed V<sub>d</sub>
                  </>
                }
                value={input.designSpeedRpm}
                onChange={(v) => onChangeInput({ ...input, designSpeedRpm: v })}
                unit="RPM"
                step={50}
              />
              {input.modelKind === 'gear' ? (
                <UnitInput
                  label="Design Life"
                  value={input.designLifeRevolutions}
                  onChange={(v) => onChangeInput({ ...input, designLifeRevolutions: v })}
                  unit="rev"
                  step={10000000}
                />
              ) : (
                <>
                  <UnitInput
                    label={
                      <>
                        Spline Len G<sub>L</sub>
                      </>
                    }
                    value={isSi ? roundClean(inToMm(input.splineLengthIn), 1) : input.splineLengthIn}
                    onChange={(v) =>
                      onChangeInput({ ...input, splineLengthIn: isSi ? mmToIn(v) : v })
                    }
                    unit={lenUnit}
                    step={isSi ? 2 : 0.1}
                  />
                  <UnitInput
                    label={
                      <>
                        Spline Dia G<sub>D</sub>
                      </>
                    }
                    value={
                      isSi ? roundClean(inToMm(input.splineDiameterIn), 1) : input.splineDiameterIn
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, splineDiameterIn: isSi ? mmToIn(v) : v })
                    }
                    unit={lenUnit}
                    step={isSi ? 2 : 0.1}
                  />
                </>
              )}
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Operating Duty"
            summary={
              input.modelKind === 'gear'
                ? `Lo=${isSi ? Math.round(lbfToN(input.operatingLoadLbs)) + ' N' : input.operatingLoadLbs + ' lbs'} · AE=${input.misalignmentDeg.toFixed(2)}°`
                : `GT=${isSi ? roundClean(inLbfToNm(input.splineTorqueInLbs), 0) + ' N·m' : input.splineTorqueInLbs + ' in·lb'}`
            }
            defaultOpen={true}
          >
            <div className="grid grid-cols-2 gap-3">
              {input.modelKind === 'gear' ? (
                <>
                  <UnitInput
                    label={
                      <>
                        Op. Load L<sub>O</sub>
                      </>
                    }
                    value={
                      isSi
                        ? roundClean(lbfToN(input.operatingLoadLbs), 1)
                        : roundClean(input.operatingLoadLbs, 1)
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, operatingLoadLbs: isSi ? nToLbf(v) : v })
                    }
                    unit={forceUnit}
                    step={isSi ? 200 : 50}
                  />
                  <UnitInput
                    label={
                      <>
                        Design Load L<sub>D</sub>
                      </>
                    }
                    value={
                      isSi
                        ? roundClean(lbfToN(input.designLoadLbs), 1)
                        : roundClean(input.designLoadLbs, 1)
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, designLoadLbs: isSi ? nToLbf(v) : v })
                    }
                    unit={forceUnit}
                    step={isSi ? 200 : 50}
                  />
                </>
              ) : (
                <>
                  <UnitInput
                    label={
                      <>
                        Torque G<sub>T</sub>
                      </>
                    }
                    value={
                      isSi
                        ? roundClean(inLbfToNm(input.splineTorqueInLbs), 1)
                        : input.splineTorqueInLbs
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, splineTorqueInLbs: isSi ? nmToInLbf(v) : v })
                    }
                    unit={torqueUnit}
                    step={isSi ? 10 : 100}
                  />
                  <UnitInput
                    label={
                      <>
                        Hardness G<sub>B</sub>
                      </>
                    }
                    value={
                      isSi
                        ? roundClean(psiToMpa(input.toothHardnessPsi), 1)
                        : input.toothHardnessPsi
                    }
                    onChange={(v) =>
                      onChangeInput({ ...input, toothHardnessPsi: isSi ? mpaToPsi(v) : v })
                    }
                    unit={stressUnit}
                    step={isSi ? 50 : 10000}
                  />
                </>
              )}

              <UnitInput
                label={
                  <>
                    Misalign. A<sub>E</sub>
                  </>
                }
                value={input.misalignmentDeg}
                onChange={(v) => onChangeInput({ ...input, misalignmentDeg: v })}
                unit="deg"
                step={0.05}
              />
            </div>

            <div className="bg-[#F9FAFB] rounded border border-[#D1D5DB] p-2.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>
                  AGMA Factor C<sub>GV</sub> (Table 8-1)
                </span>
                <strong className="font-mono text-[#0F172A] tabular-nums">
                  {input.agmaServiceFactorCGV.toFixed(2)}×
                </strong>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={primeMover}
                  onChange={(e) => handleAgmaMatrix(e.target.value as ShockClass, drivenLoad)}
                  className="rounded border border-[#D1D5DB] bg-white px-2 py-1 text-xs"
                >
                  <option value="uniform">Prime: Uniform</option>
                  <option value="medium-shock">Prime: Med Shock</option>
                  <option value="heavy-shock">Prime: Heavy Shock</option>
                </select>
                <select
                  value={drivenLoad}
                  onChange={(e) => handleAgmaMatrix(primeMover, e.target.value as ShockClass)}
                  className="rounded border border-[#D1D5DB] bg-white px-2 py-1 text-xs"
                >
                  <option value="uniform">Driven: Uniform</option>
                  <option value="medium-shock">Driven: Med Shock</option>
                  <option value="heavy-shock">Driven: Heavy Shock</option>
                </select>
              </div>
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Lubrication & Thermal"
            summary={`T=${isSi ? roundClean(fToC(input.operatingTempF), 0) + '°C' : input.operatingTempF + '°F'}`}
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label={
                  <>
                    Op. Temp T<sub>AT</sub>
                  </>
                }
                value={isSi ? roundClean(fToC(input.operatingTempF), 1) : input.operatingTempF}
                onChange={(v) => onChangeInput({ ...input, operatingTempF: isSi ? cToF(v) : v })}
                unit={tempUnit}
                step={isSi ? 5 : 10}
              />
              <UnitInput
                label={
                  <>
                    Spec Visc. ν<sub>O</sub>
                  </>
                }
                value={
                  isSi
                    ? roundClean(viscImpToPaS(input.specViscosityLbMinIn2), 4)
                    : input.specViscosityLbMinIn2
                }
                onChange={(v) =>
                  onChangeInput({
                    ...input,
                    specViscosityLbMinIn2: isSi ? viscPaSToImp(v) : v,
                  })
                }
                unit={viscUnit}
                step={isSi ? 0.005 : 1e-7}
              />
              <UnitInput
                label={
                  <>
                    Used Visc. ν<sub>L</sub>
                  </>
                }
                value={
                  isSi
                    ? roundClean(viscImpToPaS(input.usedViscosityLbMinIn2), 4)
                    : input.usedViscosityLbMinIn2
                }
                onChange={(v) =>
                  onChangeInput({
                    ...input,
                    usedViscosityLbMinIn2: isSi ? viscPaSToImp(v) : v,
                  })
                }
                unit={viscUnit}
                step={isSi ? 0.005 : 1e-7}
              />
            </div>
          </InspectorAccordion>
        </>
      }
      metrics={[
        {
          label:
            input.modelKind === 'gear' ? (
              <>
                Gear Rate λ<sub>G</sub>
              </>
            ) : (
              <>
                Spline Rate λ<sub>GS</sub>
              </>
            ),
          value: `${
            output.primaryFailureRate >= 1000
              ? output.primaryFailureRate.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })
              : output.primaryFailureRate.toFixed(2)
          } ${input.modelKind === 'gear' ? '/10⁶h' : '/10⁶ rev'}`,
          subtext: output.primaryUnit,
          statusIndicator: 'normal',
          tooltip: 'Primary NSWC-11 Chapter 8 predicted gear/spline failure rate.',
        },
        {
          label: 'Hourly Equivalent Rate',
          value: `${
            output.hourlyFailureRatePerMillionHr >= 1000
              ? output.hourlyFailureRatePerMillionHr.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })
              : output.hourlyFailureRatePerMillionHr.toFixed(2)
          } /10⁶h`,
          subtext: (
            <>
              λ<sub>B</sub> = {output.baseFailureRateLambdaB.toFixed(1)}
            </>
          ),
          statusIndicator: 'normal',
          tooltip: 'Converted hourly failure rate per million operating hours.',
        },
        {
          label: 'Implied Mean Life (MTTF)',
          value: Number.isFinite(output.impliedMeanHours)
            ? `${
                output.impliedMeanHours >= 10000
                  ? output.impliedMeanHours.toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })
                  : output.impliedMeanHours.toFixed(1)
              } hrs`
            : '∞ hrs',
          subtext: Number.isFinite(output.impliedMeanHours)
            ? `~${mttfYears >= 100 ? mttfYears.toFixed(0) : mttfYears.toFixed(1)} yrs continuous`
            : 'Zero predicted failure rate',
          statusIndicator: output.impliedMeanHours < 5000 ? 'warning' : 'normal',
          tooltip: 'Expected continuous service hours before tooth fatigue/wear failure.',
        },
      ]}
      engineeringSummary={
        <>
          Expected gear/spline MTTF is{' '}
          <strong className="text-[#0F172A]">
            {Number.isFinite(mttfYears) ? `~${mttfYears.toFixed(1)} years` : 'infinite'}
          </strong>{' '}
          at {input.operatingSpeedRpm} RPM; dominant multiplier is{' '}
          <strong className="text-[#0F172A]">
            {topDriver?.shortLabel ?? 'Baseline'} ({topDriver?.value.toFixed(2) ?? '1.00'}×)
          </strong>
          .
        </>
      }
      validation={output.validation}
      componentTitle={input.designation ?? input.modelKind}
      spec3D={{
        kind: 'gear',
        telemetry: gearTelemetry,
        params: {
          modelKind: input.modelKind,
          teethPinion,
          teethGear,
          faceWidthScale,
          operatingSpeedRpm: input.operatingSpeedRpm,
          designSpeedRpm: input.designSpeedRpm,
          operatingLoadLbs: input.operatingLoadLbs,
          designLoadLbs: input.designLoadLbs,
          misalignmentDeg: input.misalignmentDeg,
          maxFactor: maxGearFactor,
        },
      }}
      schematic2DSvg={<GearSchematicSvg kind={input.modelKind} />}
      curveTabLabel="Factor Breakdown"
      traceSteps={output.traceSteps}
      traceCopyHeader={`MECH-RELY — NSWC-11 ${input.modelKind.toUpperCase()} Trace (${
        input.designation ?? 'Custom'
      })`}
      assumptions={nswc11GearsModel.assumptions}
      reference={reference}
      curveSlot={
        <FactorContributionChart
          title="NSWC-11 Ch. 8 Gear / Spline Multiplying Factor Profile"
          subtitle="Normalized multiplying factors relative to baseline rating (dashed line = 1.0×)"
          data={factorChartData}
        />
      }
    />
  );
}
