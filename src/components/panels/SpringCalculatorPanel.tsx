import { useMemo } from 'react';
import {
  SPRING_MATERIAL_PRESETS,
  nswc11SpringsModel,
  type Nswc11SpringInput,
  type SpringType,
} from '../../lib/models/nswc11_springs';
import {
  inToMm,
  mmToIn,
  mpaToPsi,
  psiToMpa,
  roundClean,
  type UnitSystem,
} from '../../lib/units';
import type { ReferenceModelEntry, SpringComponent } from '../../types/domain';
import { UnitInput } from '../ui/Primitives';
import { SpringSchematicSvg } from '../ui/TechnicalSchematics';
import { InspectorAccordion, WorkbenchShell } from '../ui/WorkbenchShell';
import { FactorContributionChart, type FactorChartDatum } from './SharedModuleUI';

interface SpringCalculatorPanelProps {
  springs: SpringComponent[];
  input: Nswc11SpringInput;
  reference: ReferenceModelEntry | null;
  unitSystem: UnitSystem;
  onChangeInput: (next: Nswc11SpringInput) => void;
  onBrowseCatalogue: () => void;
  onReset: () => void;
  onSaveRun: () => void;
}

const SPRING_TYPES: { id: SpringType; label: string }[] = [
  { id: 'compression', label: 'Compression Spring (Eq. 4-6)' },
  { id: 'extension', label: 'Extension Spring (Sec. 4.4.2)' },
  { id: 'torsion', label: 'Torsion Spring (Eq. 4-12)' },
  { id: 'curved-washer', label: 'Curved Washer (Eq. 4-14)' },
  { id: 'wave-washer', label: 'Wave Washer (Eq. 4-16)' },
  { id: 'belleville-washer', label: 'Belleville Washer (Eq. 4-18)' },
  { id: 'cantilever', label: 'Cantilever Spring (Eq. 4-20)' },
  { id: 'beam', label: 'Beam Spring (Eq. 4-22)' },
];

const SPRING_FACTOR_META: {
  key: keyof ReturnType<typeof nswc11SpringsModel.calculate>['factors'];
  shortLabel: string;
  symbolBase: string;
  symbolSub: string;
}[] = [
  { key: 'CG', shortLabel: 'Rigidity', symbolBase: 'C', symbolSub: 'G' },
  { key: 'CE', shortLabel: 'Elasticity', symbolBase: 'C', symbolSub: 'E' },
  { key: 'CDW', shortLabel: 'Wire', symbolBase: 'C', symbolSub: 'DW' },
  { key: 'CDC', shortLabel: 'Coil', symbolBase: 'C', symbolSub: 'DC' },
  { key: 'CN', shortLabel: 'Coils', symbolBase: 'C', symbolSub: 'N' },
  { key: 'CY', shortLabel: 'Strength', symbolBase: 'C', symbolSub: 'Y' },
  { key: 'CL', shortLabel: 'Defl.', symbolBase: 'C', symbolSub: 'L' },
  { key: 'CK', shortLabel: 'Wahl', symbolBase: 'C', symbolSub: 'K' },
  { key: 'Ct', shortLabel: 'Thick.', symbolBase: 'C', symbolSub: 't' },
  { key: 'CD', shortLabel: 'Dia.', symbolBase: 'C', symbolSub: 'D' },
  { key: 'Cf', shortLabel: 'Load Defl.', symbolBase: 'C', symbolSub: 'f' },
  { key: 'CNW', shortLabel: 'Waves', symbolBase: 'C', symbolSub: 'NW' },
  { key: 'CS', shortLabel: 'Bellev.', symbolBase: 'C', symbolSub: 'S' },
  { key: 'CCS', shortLabel: 'Cycles', symbolBase: 'C', symbolSub: 'CS' },
  { key: 'CR', shortLabel: 'Corros.', symbolBase: 'C', symbolSub: 'R' },
  { key: 'CM', shortLabel: 'Mfg', symbolBase: 'C', symbolSub: 'M' },
];

export function SpringCalculatorPanel({
  springs,
  input,
  reference,
  unitSystem,
  onChangeInput,
  onBrowseCatalogue,
  onReset,
  onSaveRun,
}: SpringCalculatorPanelProps) {
  const output = useMemo(() => nswc11SpringsModel.calculate(input), [input]);

  const isSi = unitSystem === 'si';
  const lenUnit = isSi ? 'mm' : 'in';
  const stressUnit = isSi ? 'MPa' : 'psi';
  const dispLen = (inches: number) => (isSi ? roundClean(inToMm(inches), 3) : roundClean(inches, 4));
  const toLenIn = (val: number) => (isSi ? mmToIn(val) : val);
  const dispStress = (psi: number) => (isSi ? roundClean(psiToMpa(psi), 1) : roundClean(psi, 0));
  const toStressPsi = (val: number) => (isSi ? mpaToPsi(val) : val);

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    return SPRING_FACTOR_META.filter((m) => {
      const v = f[m.key];
      return v !== undefined && Number.isFinite(v);
    }).map((m) => ({
      shortLabel: m.shortLabel,
      symbolBase: m.symbolBase,
      symbolSub: m.symbolSub,
      value: Number((f[m.key] as number).toFixed(4)),
    }));
  }, [output.factors]);

  const matchedCatalogueId = useMemo(() => {
    const match = springs.find(
      (s) =>
        s.designation === input.designation &&
        Math.abs(s.tensileStrengthPsi - input.tensileStrengthPsi) < 1 &&
        Math.abs(s.deflectionIn - input.deflectionIn) < 1e-4 &&
        Math.abs(s.cycleRateCpm - input.cycleRateCpm) < 1e-4 &&
        (s.wireDiameterIn === undefined || Math.abs(s.wireDiameterIn - input.wireDiameterIn) < 1e-4) &&
        (s.odIn === undefined || Math.abs(s.odIn - input.odIn) < 1e-4) &&
        (s.idIn === undefined || Math.abs(s.idIn - input.idIn) < 1e-4) &&
        (s.thicknessIn === undefined || Math.abs(s.thicknessIn - input.thicknessIn) < 1e-4)
    );
    return match ? match.id : 'custom';
  }, [springs, input]);

  const matchedMaterialName = useMemo(() => {
    const mat = SPRING_MATERIAL_PRESETS.find(
      (m) =>
        Math.abs(m.tensileStrengthPsi - input.tensileStrengthPsi) < 1 &&
        Math.abs(m.modulusElasticityPsi - input.modulusElasticityPsi) < 1
    );
    return mat ? mat.name : 'custom';
  }, [input.tensileStrengthPsi, input.modulusElasticityPsi]);

  const handleLoadCatalogPreset = (id: string) => {
    if (id === 'custom') return;
    const s = springs.find((item) => item.id === id);
    if (!s) return;
    const mappedType: SpringType =
      s.referenceModelId === 'springs-belleville-washer' ? 'belleville-washer' : 'compression';
    onChangeInput({
      ...input,
      designation: s.designation,
      springType: mappedType,
      materialName: s.material,
      modulusRigidityPsi: s.modulusRigidityPsi ?? input.modulusRigidityPsi,
      modulusElasticityPsi: s.modulusElasticityPsi ?? input.modulusElasticityPsi,
      tensileStrengthPsi: s.tensileStrengthPsi,
      wireDiameterIn: s.wireDiameterIn ?? input.wireDiameterIn,
      meanCoilDiameterIn: s.meanCoilDiameterIn ?? input.meanCoilDiameterIn,
      activeCoilsNa: s.activeCoilsNa ?? input.activeCoilsNa,
      odIn: s.odIn ?? input.odIn,
      idIn: s.idIn ?? input.idIn,
      thicknessIn: s.thicknessIn ?? input.thicknessIn,
      deflectionIn: s.deflectionIn,
      cycleRateCpm: s.cycleRateCpm,
    });
  };

  const handleMaterialPreset = (name: string) => {
    if (name === 'custom') return;
    const mat = SPRING_MATERIAL_PRESETS.find((m) => m.name === name);
    if (!mat) return;
    onChangeInput({
      ...input,
      materialName: mat.name,
      modulusRigidityPsi: mat.modulusRigidityPsi ?? input.modulusRigidityPsi,
      modulusElasticityPsi: mat.modulusElasticityPsi,
      tensileStrengthPsi: mat.tensileStrengthPsi,
    });
  };

  const isHelical =
    input.springType === 'compression' ||
    input.springType === 'extension' ||
    input.springType === 'torsion';
  const isWasher =
    input.springType === 'curved-washer' ||
    input.springType === 'wave-washer' ||
    input.springType === 'belleville-washer';

  const mttfYears = Number.isFinite(output.impliedMeanHours) ? output.impliedMeanHours / 8760 : 0;
  const peakFactor = Math.max(0, ...factorChartData.map((d) => d.value));
  const topDatum = [...factorChartData].sort((a, b) => b.value - a.value)[0];
  const springTelemetry = `Peak Factor: ${peakFactor.toFixed(2)}× · Defl: ${
    isSi ? `${roundClean(inToMm(input.deflectionIn), 1)} mm` : `${roundClean(input.deflectionIn, 2)} in`
  } · ${input.cycleRateCpm} cpm`;

  return (
    <WorkbenchShell
      presetSelectSlot={
        <select
          value={matchedCatalogueId}
          onChange={(e) => handleLoadCatalogPreset(e.target.value)}
          className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
        >
          {springs.map((s) => (
            <option key={s.id} value={s.id}>
              {s.designation} ({s.subType} · TS ={' '}
              {isSi
                ? `${Math.round(psiToMpa(s.tensileStrengthPsi))} MPa`
                : `${Math.round(s.tensileStrengthPsi / 1000)} ksi`}
              )
            </option>
          ))}
          {matchedCatalogueId === 'custom' && (
            <option value="custom">Custom / Modified Spring Parameters</option>
          )}
        </select>
      }
      onBrowseCatalogue={onBrowseCatalogue}
      onReset={onReset}
      onSaveRun={onSaveRun}
      accordionsSlot={
        <>
          <InspectorAccordion
            title="Material & Model"
            summary={`${input.springType} · TS ${dispStress(input.tensileStrengthPsi)} ${stressUnit}`}
            defaultOpen={true}
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Spring Model (λ<sub>SP,B</sub>)
              </label>
              <select
                value={input.springType}
                onChange={(e) =>
                  onChangeInput({ ...input, springType: e.target.value as SpringType })
                }
                className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium focus:border-[#1D4ED8] focus:outline-none"
              >
                {SPRING_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Material Preset (Tables 4-2 &amp; 4-3)
              </label>
              <select
                value={matchedMaterialName}
                onChange={(e) => handleMaterialPreset(e.target.value)}
                className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium focus:border-[#1D4ED8] focus:outline-none"
              >
                {SPRING_MATERIAL_PRESETS.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name} (TS ={' '}
                    {isSi
                      ? `${Math.round(psiToMpa(m.tensileStrengthPsi))} MPa`
                      : `${(m.tensileStrengthPsi / 1000).toFixed(0)} ksi`}
                    )
                  </option>
                ))}
                {matchedMaterialName === 'custom' && (
                  <option value="custom">Custom Material Properties</option>
                )}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {input.springType === 'compression' || input.springType === 'extension' ? (
                <UnitInput
                  label={
                    <>
                      Rigidity G<sub>M</sub>
                    </>
                  }
                  value={dispStress(input.modulusRigidityPsi)}
                  onChange={(v) => onChangeInput({ ...input, modulusRigidityPsi: toStressPsi(v) })}
                  unit={stressUnit}
                  step={isSi ? 500 : 100000}
                  min={isSi ? 100 : 10000}
                />
              ) : (
                <UnitInput
                  label={
                    <>
                      Elasticity E<sub>M</sub>
                    </>
                  }
                  value={dispStress(input.modulusElasticityPsi)}
                  onChange={(v) =>
                    onChangeInput({ ...input, modulusElasticityPsi: toStressPsi(v) })
                  }
                  unit={stressUnit}
                  step={isSi ? 1000 : 500000}
                  min={isSi ? 100 : 10000}
                />
              )}
              <UnitInput
                label={
                  <>
                    Tensile T<sub>S</sub>
                  </>
                }
                value={dispStress(input.tensileStrengthPsi)}
                onChange={(v) => onChangeInput({ ...input, tensileStrengthPsi: toStressPsi(v) })}
                unit={stressUnit}
                step={isSi ? 10 : 1000}
                min={isSi ? 10 : 1000}
              />
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Geometry"
            summary={
              isHelical
                ? `Dw=${dispLen(input.wireDiameterIn)} ${lenUnit} · Na=${input.activeCoilsNa}`
                : `t=${dispLen(input.thicknessIn)} ${lenUnit}`
            }
            defaultOpen={true}
          >
            <div className="grid grid-cols-2 gap-3">
              {isHelical ? (
                <>
                  <UnitInput
                    label={
                      <>
                        Wire Dia D<sub>W</sub>
                      </>
                    }
                    value={dispLen(input.wireDiameterIn)}
                    onChange={(v) => onChangeInput({ ...input, wireDiameterIn: toLenIn(v) })}
                    unit={lenUnit}
                    step={isSi ? 0.1 : 0.005}
                    min={isSi ? 0.1 : 0.005}
                  />
                  <UnitInput
                    label={
                      <>
                        Coil Dia D<sub>C</sub>
                      </>
                    }
                    value={dispLen(input.meanCoilDiameterIn)}
                    onChange={(v) => onChangeInput({ ...input, meanCoilDiameterIn: toLenIn(v) })}
                    unit={lenUnit}
                    step={isSi ? 0.5 : 0.02}
                    min={isSi ? 0.5 : 0.02}
                  />
                  <UnitInput
                    label={
                      <>
                        Active Coils N<sub>a</sub>
                      </>
                    }
                    value={input.activeCoilsNa}
                    onChange={(v) => onChangeInput({ ...input, activeCoilsNa: v })}
                    unit="coils"
                    step={1}
                    min={1}
                  />
                  {input.springType === 'torsion' ? (
                    <UnitInput
                      label="Rotation θ"
                      value={input.angularDeflectionRev}
                      onChange={(v) => onChangeInput({ ...input, angularDeflectionRev: v })}
                      unit="rev"
                      step={0.05}
                    />
                  ) : (
                    <UnitInput
                      label={
                        <>
                          Defl. L<sub>1</sub>−L<sub>2</sub>
                        </>
                      }
                      value={dispLen(input.deflectionIn)}
                      onChange={(v) => onChangeInput({ ...input, deflectionIn: toLenIn(v) })}
                      unit={lenUnit}
                      step={isSi ? 1 : 0.05}
                    />
                  )}
                </>
              ) : (
                <>
                  <UnitInput
                    label="Thickness t"
                    value={dispLen(input.thicknessIn)}
                    onChange={(v) => onChangeInput({ ...input, thicknessIn: toLenIn(v) })}
                    unit={lenUnit}
                    step={isSi ? 0.1 : 0.005}
                  />
                  <UnitInput
                    label="Deflection f"
                    value={dispLen(input.deflectionIn)}
                    onChange={(v) => onChangeInput({ ...input, deflectionIn: toLenIn(v) })}
                    unit={lenUnit}
                    step={isSi ? 0.1 : 0.005}
                  />
                  {isWasher ? (
                    <UnitInput
                      label="Washer OD"
                      value={dispLen(input.odIn)}
                      onChange={(v) => onChangeInput({ ...input, odIn: toLenIn(v) })}
                      unit={lenUnit}
                      step={isSi ? 1 : 0.05}
                    />
                  ) : (
                    <UnitInput
                      label="Active Length L"
                      value={dispLen(input.lengthIn)}
                      onChange={(v) => onChangeInput({ ...input, lengthIn: toLenIn(v) })}
                      unit={lenUnit}
                      step={isSi ? 2 : 0.1}
                    />
                  )}
                  {input.springType === 'belleville-washer' && (
                    <UnitInput
                      label="Washer ID"
                      value={dispLen(input.idIn)}
                      onChange={(v) => onChangeInput({ ...input, idIn: toLenIn(v) })}
                      unit={lenUnit}
                      step={isSi ? 1 : 0.05}
                    />
                  )}
                  {input.springType === 'wave-washer' && (
                    <UnitInput
                      label={
                        <>
                          Waves N<sub>W</sub>
                        </>
                      }
                      value={input.numberOfWaves}
                      onChange={(v) => onChangeInput({ ...input, numberOfWaves: v })}
                      unit="3–8"
                      step={1}
                      min={1}
                    />
                  )}
                </>
              )}
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Operating Duty & Factors"
            summary={`${input.cycleRateCpm} cpm · CR=${input.corrosiveFactorCR} · CM=${input.manufacturingFactorCM}`}
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Cycle Rate CR"
                value={input.cycleRateCpm}
                onChange={(v) => onChangeInput({ ...input, cycleRateCpm: v })}
                unit="cpm"
                step={10}
                min={0}
              />
              <UnitInput
                label={
                  <>
                    Corrosion C<sub>R</sub>
                  </>
                }
                value={input.corrosiveFactorCR}
                onChange={(v) => onChangeInput({ ...input, corrosiveFactorCR: v })}
                unit="≥1.0"
                step={0.1}
                min={1.0}
              />
              <UnitInput
                label={
                  <>
                    QC Factor C<sub>M</sub>
                  </>
                }
                value={input.manufacturingFactorCM}
                onChange={(v) => onChangeInput({ ...input, manufacturingFactorCM: v })}
                unit="≥1.0"
                step={0.1}
                min={1.0}
              />
            </div>
          </InspectorAccordion>
        </>
      }
      metrics={[
        {
          label: (
            <>
              Failure Rate λ<sub>SP</sub>
            </>
          ),
          value: `${output.failureRatePerMillionHours.toFixed(3)} /10⁶h`,
          subtext: (
            <>
              λ<sub>SP,B</sub> = {output.baseFailureRateLambdaB}
            </>
          ),
          statusIndicator: 'normal',
          tooltip: 'Predicted spring failure rate per million operating hours (NSWC-11 Ch. 4).',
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
            ? `~${mttfYears.toFixed(1)} yrs continuous duty`
            : 'Zero cycle rate (static)',
          statusIndicator: 'normal',
          tooltip: 'Implied continuous operating hours before failure (10⁶ / λ_SP).',
        },
        {
          label:
            output.wahlFactorKW !== null ? (
              <>
                Wahl Factor K<sub>W</sub>
              </>
            ) : output.bellevilleRatioR !== null ? (
              'Washer Ratio R'
            ) : (
              <>
                Cycle Factor C<sub>CS</sub>
              </>
            ),
          value:
            output.wahlFactorKW !== null
              ? `${output.wahlFactorKW.toFixed(3)}×`
              : output.bellevilleRatioR !== null
              ? `${output.bellevilleRatioR.toFixed(2)}×`
              : `${output.factors.CCS.toFixed(3)}×`,
          subtext:
            output.springIndexR !== null
              ? `Spring index r = ${output.springIndexR.toFixed(2)}`
              : 'NSWC-11 Ch. 4',
          statusIndicator:
            output.wahlFactorKW !== null && output.wahlFactorKW > 1.6 ? 'warning' : 'normal',
          tooltip: 'Inner-coil curvature shear multiplier K_W or dominant spring geometry ratio.',
        },
      ]}
      engineeringSummary={
        <>
          Expected spring MTTF is{' '}
          <strong className="text-[#0F172A]">
            {Number.isFinite(mttfYears) ? `~${mttfYears.toFixed(1)} years` : 'infinite'}
          </strong>{' '}
          at {input.cycleRateCpm} cpm; peak multiplying factor is{' '}
          <strong className="text-[#0F172A]">
            {topDatum?.shortLabel ?? 'Baseline'} ({peakFactor.toFixed(2)}×)
          </strong>
          .
        </>
      }
      validation={output.validation}
      componentTitle={input.designation ?? input.springType}
      spec3D={{
        kind: 'spring',
        telemetry: springTelemetry,
        params: {
          springType: input.springType,
          wireDiameterIn: input.wireDiameterIn,
          meanCoilDiameterIn: input.meanCoilDiameterIn,
          activeCoilsNa: input.activeCoilsNa,
          deflectionIn: input.deflectionIn,
          angularDeflectionRev: input.angularDeflectionRev,
          odIn: input.odIn,
          idIn: input.idIn,
          thicknessIn: input.thicknessIn,
          lengthIn: input.lengthIn,
          cycleRateCpm: input.cycleRateCpm,
          peakFactor,
        },
      }}
      schematic2DSvg={<SpringSchematicSvg springType={input.springType} />}
      curveTabLabel="Factor Breakdown"
      traceSteps={output.traceSteps}
      traceCopyHeader={`MECH-RELY — NSWC-11 Spring Trace (${input.designation ?? input.springType})`}
      assumptions={nswc11SpringsModel.assumptions}
      reference={reference}
      curveSlot={
        <FactorContributionChart
          title="NSWC-11 Ch. 4 Multiplying Factor Profile"
          subtitle="Factors > 1.0× accelerate failure rate relative to nominal baseline (dashed line = 1.0×)"
          data={factorChartData}
        />
      }
    />
  );
}
