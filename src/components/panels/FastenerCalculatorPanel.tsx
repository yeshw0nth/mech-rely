import { useMemo } from 'react';
import {
  FASTENER_COATING_PRESETS,
  FASTENER_GRADE_TABLE,
  getGradeSpec,
  nswc11FastenersModel,
  type FastenerImpactCategory,
  type FastenerLoadType,
  type FastenerThreadProcess,
  type FastenerVibrationMode,
  type Nswc11FastenerInput,
} from '../../lib/models/nswc11_fasteners';
import {
  cToF,
  fToC,
  inLbfToNm,
  inToMm,
  mmToIn,
  mpaToPsi,
  nmToInLbf,
  pitchMmToTpi,
  psiToMpa,
  roundClean,
  tpiToPitchMm,
  type UnitSystem,
} from '../../lib/units';
import type { FastenerComponent, ReferenceModelEntry } from '../../types/domain';
import { HelpTooltip, SegmentedControl, UnitInput } from '../ui/Primitives';
import { FastenerSchematicSvg } from '../ui/TechnicalSchematics';
import { InspectorAccordion, WorkbenchShell } from '../ui/WorkbenchShell';
import { FactorContributionChart, type FactorChartDatum } from './SharedModuleUI';

interface FastenerCalculatorPanelProps {
  fasteners: FastenerComponent[];
  input: Nswc11FastenerInput;
  reference: ReferenceModelEntry | null;
  unitSystem: UnitSystem;
  onChangeInput: (next: Nswc11FastenerInput) => void;
  onBrowseCatalogue: () => void;
  onReset: () => void;
  onSaveRun: () => void;
}

export function FastenerCalculatorPanel({
  fasteners,
  input,
  reference,
  unitSystem,
  onChangeInput,
  onBrowseCatalogue,
  onReset,
  onSaveRun,
}: FastenerCalculatorPanelProps) {
  const output = useMemo(() => nswc11FastenersModel.calculate(input), [input]);
  const gradeSpec = useMemo(() => getGradeSpec(input.gradeId), [input.gradeId]);

  const isSi = unitSystem === 'si';
  const lenUnit = isSi ? 'mm' : 'in';
  const torqueUnit = isSi ? 'N·m' : 'in·lb';
  const tempUnit = isSi ? '°C' : '°F';
  const stressUnit = isSi ? 'MPa' : 'kpsi';

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    return [
      { shortLabel: 'Size', symbolBase: 'C', symbolSub: 'SZ', value: Number(f.CSZ.toFixed(4)) },
      { shortLabel: 'Load', symbolBase: 'C', symbolSub: 'L', value: Number(f.CL.toFixed(4)) },
      { shortLabel: 'Temp', symbolBase: 'C', symbolSub: 'T', value: Number(f.CT.toFixed(4)) },
      { shortLabel: 'Impact', symbolBase: 'C', symbolSub: 'I', value: Number(f.CI.toFixed(4)) },
      { shortLabel: 'Thread', symbolBase: 'C', symbolSub: 'K', value: Number(f.CK.toFixed(4)) },
    ];
  }, [output.factors]);

  const matchedCatalogueId = useMemo(() => {
    const match = fasteners.find(
      (f) =>
        f.designation === input.designation &&
        f.gradeId === input.gradeId &&
        Math.abs(mmToIn(f.diameterMm) - input.majorDiameterIn) < 1e-3 &&
        Math.abs(nmToInLbf(f.torqueNm) - input.appliedTorqueInLb) < 1.0 &&
        f.loadType === input.loadType &&
        f.impactCategory === input.impactCategory &&
        f.threadProcess === input.threadProcess
    );
    return match ? match.id : 'custom';
  }, [fasteners, input]);

  const handleLoadPreset = (id: string) => {
    if (id === 'custom') return;
    const f = fasteners.find((item) => item.id === id);
    if (!f) return;
    onChangeInput({
      ...input,
      designation: f.designation,
      gradeId: f.gradeId,
      majorDiameterIn: mmToIn(f.diameterMm),
      threadsPerInch: pitchMmToTpi(f.pitchMm),
      effectiveLengthIn: mmToIn(f.lengthMm),
      appliedTorqueInLb: nmToInLbf(f.torqueNm),
      torqueCoefficientC: f.torqueCoeffC,
      operatingTempF: f.operatingTempF,
      ultimateStrengthKpsi: f.ultimateStrengthKpsi,
      loadType: f.loadType,
      impactCategory: f.impactCategory,
      vibrationMode: f.vibrationMode,
      threadProcess: f.threadProcess,
      useTableStandardSize: true,
    });
  };

  const mttfYears = Number.isFinite(output.impliedMeanHours) ? output.impliedMeanHours / 8760 : 0;
  const preloadStressDisplay = Number.isFinite(output.preloadStressKpsi)
    ? isSi
      ? `${roundClean(psiToMpa(output.preloadStressKpsi * 1000), 0)} MPa`
      : `${roundClean(output.preloadStressKpsi, 1)} kpsi`
    : '—';
  const proofStressDisplay = isSi
    ? `${Math.round(psiToMpa(output.proofLoadKpsi * 1000))} MPa`
    : `${output.proofLoadKpsi} kpsi`;
  const maxFastenerFactor = Math.max(0, ...factorChartData.map((d) => d.value));
  const proofPctText = Number.isFinite(output.proofUtilizationPercent)
    ? `${output.proofUtilizationPercent.toFixed(0)}%`
    : '—';
  const fastenerTelemetry = `Preload ${proofPctText} Proof · Vib: ${
    input.vibrationMode
  } · Peak ${maxFastenerFactor.toFixed(2)}×`;

  return (
    <WorkbenchShell
      presetSelectSlot={
        <select
          value={matchedCatalogueId}
          onChange={(e) => handleLoadPreset(e.target.value)}
          className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
        >
          {fasteners.map((f) => (
            <option key={f.id} value={f.id}>
              [{f.applicationTag}] {f.designation} —{' '}
              {isSi ? `${f.torqueNm} N·m` : `${roundClean(nmToInLbf(f.torqueNm), 0)} in·lb`}
            </option>
          ))}
          {matchedCatalogueId === 'custom' && (
            <option value="custom">Custom / Modified Fastener Joint</option>
          )}
        </select>
      }
      onBrowseCatalogue={onBrowseCatalogue}
      onReset={onReset}
      onSaveRun={onSaveRun}
      accordionsSlot={
        <>
          <InspectorAccordion
            title="Material & Grade"
            summary={`${gradeSpec.id} · UTS ${roundClean(
              isSi ? psiToMpa(input.ultimateStrengthKpsi * 1000) : input.ultimateStrengthKpsi,
              0
            )} ${stressUnit}`}
            defaultOpen={true}
          >
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1">
                <span>Standard Grade (Table 16-5)</span>
                <HelpTooltip text="Selects base failure rate λ(F,B) and proof load across SAE, ISO, and ASTM structural bolts." />
              </label>
              <select
                value={input.gradeId}
                onChange={(e) => {
                  const nextGrade = getGradeSpec(e.target.value);
                  onChangeInput({
                    ...input,
                    gradeId: nextGrade.id,
                    ultimateStrengthKpsi: nextGrade.defaultUtsKpsi,
                  });
                }}
                className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium focus:border-[#1D4ED8] focus:outline-none"
              >
                {FASTENER_GRADE_TABLE.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label} — Base {g.lambdaFB.toFixed(3)} /10⁶h
                  </option>
                ))}
              </select>
            </div>
            <UnitInput
              label="Ult. Strength (UTS)"
              value={
                isSi
                  ? roundClean(psiToMpa(input.ultimateStrengthKpsi * 1000), 0)
                  : roundClean(input.ultimateStrengthKpsi, 0)
              }
              onChange={(v) =>
                onChangeInput({
                  ...input,
                  ultimateStrengthKpsi: isSi ? mpaToPsi(v) / 1000 : v,
                })
              }
              unit={stressUnit}
              step={isSi ? 20 : 5}
              tooltip="Bolt ultimate tensile strength used for Table 16-6 C(L) and hydrogen embrittlement (>160 ksi) guardrails."
            />
          </InspectorAccordion>

          <InspectorAccordion
            title="Geometry & Threads"
            summary={`d=${roundClean(
              isSi ? inToMm(input.majorDiameterIn) : input.majorDiameterIn,
              2
            )} ${lenUnit} · ${input.threadProcess}`}
            defaultOpen={true}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Nominal Dia d"
                value={
                  isSi
                    ? roundClean(inToMm(input.majorDiameterIn), 2)
                    : roundClean(input.majorDiameterIn, 4)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, majorDiameterIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 1 : 0.05}
                tooltip="Outer nominal bolt diameter d used in tensile area Eq. (16-3)."
              />
              <UnitInput
                label={isSi ? 'Pitch p' : 'Threads / In N'}
                value={
                  isSi
                    ? roundClean(tpiToPitchMm(input.threadsPerInch), 2)
                    : roundClean(input.threadsPerInch, 1)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, threadsPerInch: isSi ? pitchMmToTpi(v) : v })
                }
                unit={isSi ? 'mm' : 'tpi'}
                step={isSi ? 0.25 : 1}
                tooltip="Thread pitch determining tensile stress area As."
              />
              <UnitInput
                label={
                  <>
                    Effective Grip L<sub>E</sub>
                  </>
                }
                value={
                  isSi
                    ? roundClean(inToMm(input.effectiveLengthIn), 1)
                    : roundClean(input.effectiveLengthIn, 3)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, effectiveLengthIn: isSi ? mmToIn(v) : v })
                }
                unit={lenUnit}
                step={isSi ? 5 : 0.25}
                tooltip="Clamped joint thickness plus half bolt head & nut thickness (Fig. 16.1)."
              />
              <div className="col-span-2 flex items-center justify-between gap-2 pt-1">
                <span className="text-xs font-medium text-slate-600">
                  Thread Process (C<sub>K</sub>)
                </span>
                <SegmentedControl
                  fullWidth={false}
                  value={input.threadProcess}
                  onChange={(tp: FastenerThreadProcess) =>
                    onChangeInput({ ...input, threadProcess: tp })
                  }
                  options={[
                    { id: 'rolled', label: 'Rolled' },
                    { id: 'cut', label: 'Cut' },
                  ]}
                />
              </div>
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Operating Duty & Torque"
            summary={`T=${roundClean(
              isSi ? inLbfToNm(input.appliedTorqueInLb) : input.appliedTorqueInLb,
              1
            )} ${torqueUnit} · ${input.loadType}`}
            defaultOpen={true}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label="Assembly Torque T"
                value={
                  isSi
                    ? roundClean(inLbfToNm(input.appliedTorqueInLb), 1)
                    : roundClean(input.appliedTorqueInLb, 1)
                }
                onChange={(v) =>
                  onChangeInput({ ...input, appliedTorqueInLb: isSi ? nmToInLbf(v) : v })
                }
                unit={torqueUnit}
                step={isSi ? 5 : 25}
                tooltip="Wrench tightening torque Eq. (16-1) checked against grade proof load."
              />
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Load Mode (C<sub>L</sub>)
                </label>
                <select
                  value={input.loadType}
                  onChange={(e) =>
                    onChangeInput({ ...input, loadType: e.target.value as FastenerLoadType })
                  }
                  className="w-full rounded border border-[#D1D5DB] bg-white px-2 py-1.5 text-xs font-medium"
                >
                  <option value="axial">Axial Clamping</option>
                  <option value="bending">Bending</option>
                  <option value="torsion-shear">Torsion/Shear (1.72×)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Coating / Friction c (Table 16-3)
              </label>
              <select
                value={
                  FASTENER_COATING_PRESETS.some(
                    (p) => Math.abs(p.torqueCoeffC - input.torqueCoefficientC) < 1e-4
                  )
                    ? input.torqueCoefficientC
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    onChangeInput({ ...input, torqueCoefficientC: Number(e.target.value) });
                  }
                }}
                className="w-full rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-medium"
              >
                {FASTENER_COATING_PRESETS.map((p) => (
                  <option key={p.label} value={p.torqueCoeffC}>
                    {p.label}
                  </option>
                ))}
                <option value="custom">Custom (c = {input.torqueCoefficientC.toFixed(2)})</option>
              </select>
            </div>
          </InspectorAccordion>

          <InspectorAccordion
            title="Environment & Shock"
            summary={`To=${isSi ? roundClean(fToC(input.operatingTempF), 0) + '°C' : input.operatingTempF + '°F'} · ${input.impactCategory}`}
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-3">
              <UnitInput
                label={
                  <>
                    Op. Temp T<sub>O</sub>
                  </>
                }
                value={isSi ? roundClean(fToC(input.operatingTempF), 1) : input.operatingTempF}
                onChange={(v) =>
                  onChangeInput({ ...input, operatingTempF: isSi ? cToF(v) : v })
                }
                unit={tempUnit}
                step={isSi ? 5 : 10}
                tooltip="Operating temperature; C(T) increases above 160 °F (71 °C)."
              />
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Shock (C<sub>I</sub>)
                </label>
                <select
                  value={input.impactCategory}
                  onChange={(e) =>
                    onChangeInput({
                      ...input,
                      impactCategory: e.target.value as FastenerImpactCategory,
                    })
                  }
                  className="w-full rounded border border-[#D1D5DB] bg-white px-2 py-1.5 text-xs font-medium"
                >
                  <option value="light">Light (Motors/Pumps)</option>
                  <option value="medium">Medium (Compressors)</option>
                  <option value="heavy">Heavy (Presses/Shears)</option>
                  <option value="very-heavy">Very Heavy (Crushers)</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-medium text-slate-600">Vibration Level</span>
              <SegmentedControl
                fullWidth={false}
                value={input.vibrationMode}
                onChange={(v: FastenerVibrationMode) =>
                  onChangeInput({ ...input, vibrationMode: v })
                }
                options={[
                  { id: 'normal', label: 'Normal' },
                  { id: 'high', label: 'High Vib' },
                ]}
              />
            </div>
          </InspectorAccordion>
        </>
      }
      metrics={[
        {
          label: (
            <>
              Failure Rate λ<sub>F</sub>
            </>
          ),
          value: Number.isFinite(output.failureRatePerMillionHours)
            ? `${output.failureRatePerMillionHours.toFixed(4)} /10⁶h`
            : '—',
          subtext: (
            <>
              λ<sub>F,B</sub> ={' '}
              {Number.isFinite(output.baseFailureRateLambdaB)
                ? output.baseFailureRateLambdaB.toFixed(3)
                : '—'}
            </>
          ),
          statusIndicator: 'normal',
          tooltip: 'Expected fastener failures per million operating hours (NSWC-11 Eq. 16-6).',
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
          tooltip: 'Constant-rate mean time between failures (10⁶ / λf).',
        },
        {
          label: 'Preload Stress / Proof',
          value: Number.isFinite(output.preloadStressKpsi) ? preloadStressDisplay : '—',
          subtext: Number.isFinite(output.proofUtilizationPercent)
            ? `${output.proofUtilizationPercent.toFixed(0)}% of ${proofStressDisplay} proof`
            : 'Check torque inputs',
          statusIndicator:
            output.proofUtilizationPercent > 95
              ? 'critical'
              : output.proofUtilizationPercent > 85 || output.proofUtilizationPercent < 30
              ? 'warning'
              : 'normal',
          tooltip: 'Tensile bolt preload stress from torque compared against grade proof load.',
        },
      ]}
      engineeringSummary={
        output.validation.valid ? (
          <>
            Expected fastener MTTF is{' '}
            <strong className="text-[#0F172A]">
              {mttfYears >= 100 ? `${mttfYears.toFixed(0)} years` : `${mttfYears.toFixed(1)} years`}
            </strong>{' '}
            under {input.loadType} duty; primary reliability driver is{' '}
            <strong className="text-[#0F172A]">{output.dominantDriverLabel}</strong>.
          </>
        ) : (
          'Resolve invalid diameter, thread pitch, or torque inputs to compute fastener reliability.'
        )
      }
      validation={output.validation}
      componentTitle={input.designation ?? gradeSpec.label}
      spec3D={{
        kind: 'fastener',
        telemetry: fastenerTelemetry,
        params: {
          majorDiameterIn: input.majorDiameterIn,
          effectiveLengthIn: input.effectiveLengthIn,
          threadsPerInch: input.threadsPerInch,
          loadType: input.loadType,
          impactCategory: input.impactCategory,
          vibrationMode: input.vibrationMode,
          proofUtilizationPercent: output.proofUtilizationPercent,
          operatingTempF: input.operatingTempF,
          maxFactor: maxFastenerFactor,
        },
      }}
      schematic2DSvg={<FastenerSchematicSvg loadType={input.loadType} />}
      curveTabLabel="Factor Breakdown"
      traceSteps={output.traceSteps}
      traceCopyHeader={`MECH-RELY — NSWC-11 Fastener Trace (${input.designation ?? gradeSpec.label})`}
      assumptions={nswc11FastenersModel.assumptions}
      reference={reference}
      curveSlot={
        <FactorContributionChart
          title="NSWC-11 Ch. 16 Fastener Multiplying Factor Profile"
          subtitle="Multipliers > 1.0× accelerate fastener fatigue/loosening rate relative to baseline (dashed line = 1.0×)"
          data={factorChartData}
        />
      }
    />
  );
}
