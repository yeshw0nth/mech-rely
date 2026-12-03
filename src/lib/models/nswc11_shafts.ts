import type {
  GuardrailMessage,
  ModelModule,
  TraceStep,
  ValidationResult,
} from './types';

export type ShaftSurfaceFinish =
  | 'polished'
  | 'ground'
  | 'hot-rolled'
  | 'machined-cold-drawn'
  | 'forged';

export type ShaftApplicationKind = 'actuator' | 'compressor' | 'motor' | 'pump';

export interface ShaftMaterialSpec {
  name: string;
  tensileStrengthKpsi: number;
  enduranceStrengthKpsi: number;
  modulusElasticityMpsi: number;
}

/** NSWC-11 Chapter 20 Table 20-5 (p. 20-11) Shaft Material Strengths */
export const SHAFT_MATERIAL_PRESETS: ShaftMaterialSpec[] = [
  { name: 'Alloy Steel (AISI 4140 / EN24)', tensileStrengthKpsi: 140, enduranceStrengthKpsi: 61.6, modulusElasticityMpsi: 30 },
  { name: 'High Carbon Steel (AISI 1045 / EN8)', tensileStrengthKpsi: 100, enduranceStrengthKpsi: 43, modulusElasticityMpsi: 30 },
  { name: 'Stainless Steel (304 / 316 / 17-4)', tensileStrengthKpsi: 110, enduranceStrengthKpsi: 33, modulusElasticityMpsi: 29 },
  { name: 'Cast Steel, Carbon', tensileStrengthKpsi: 85, enduranceStrengthKpsi: 42.5, modulusElasticityMpsi: 30 },
  { name: 'Low Alloy Cast Steel', tensileStrengthKpsi: 110, enduranceStrengthKpsi: 55, modulusElasticityMpsi: 30 },
  { name: 'Wrought Aluminum (6061 / 7075)', tensileStrengthKpsi: 45, enduranceStrengthKpsi: 15.8, modulusElasticityMpsi: 10.3 },
  { name: 'Cast Aluminum', tensileStrengthKpsi: 34, enduranceStrengthKpsi: 12.9, modulusElasticityMpsi: 10.3 },
];

/** NSWC-11 Chapter 20 Table 20-6 (p. 20-11) Allowable Shaft Bending b (inches) */
export const SHAFT_DEFLECTION_LIMITS: Record<ShaftApplicationKind, { label: string; allowableIn: number }> = {
  pump: { label: 'Centrifugal Pump (b = 0.007 in)', allowableIn: 0.007 },
  motor: { label: 'Electric Motor Rotor (b = 0.010 in)', allowableIn: 0.010 },
  actuator: { label: 'Actuator Spindle (b = 0.007 in)', allowableIn: 0.007 },
  compressor: { label: 'Compressor Shaft (b = 0.025 in)', allowableIn: 0.025 },
};

/** NSWC-11 Chapter 20 Table 20-4 (p. 20-10) Groove Stress Concentration Factor C_SC,G */
const GROOVE_H_OVER_D = [0.05, 0.10, 0.20, 0.30];
const GROOVE_H_OVER_R = [0.1, 0.5, 1.0, 2.0, 4.0, 6.0, 8.0];
const GROOVE_TABLE: (number | null)[][] = [
  [1.10, 1.45, 1.60, 2.00, 2.05, null, null],
  [1.00, 1.27, 1.40, 1.70, 2.00, 2.25, null],
  [1.00, 1.10, 1.20, 1.31, 1.60, 1.75, 2.00],
  [1.00, 1.10, 1.10, 1.20, 1.35, 1.48, 1.55],
];

export interface Nswc11ShaftInput {
  designation?: string;
  materialName?: string;
  surfaceFinish: ShaftSurfaceFinish;
  applicationKind: ShaftApplicationKind;
  /** Material ultimate tensile strength T_S (kpsi) for Table 20-3 */
  tensileStrengthKpsi: number;
  /** Modulus of elasticity E (mpsi = 10^6 psi) from Table 20-5 */
  modulusElasticityMpsi: number;
  /** Design target cycles N (cycles, e.g. 1e8 for Curve B / 1e9 high-cycle shaft) */
  designCycles: number;
  /** Transmitted power (hp) for Eq. (20-1) */
  transmittedHp: number;
  /** Shaft speed N (RPM) for Eq. (20-1) & cycle-to-hour rate conversion */
  rpm: number;
  /** Fluid radial unbalance force / radial load F (lb) */
  radialLoadLb: number;
  /** Allowable shaft deflection b (in) per Table 20-6 */
  allowableDeflectionIn: number;
  /** Primary / smaller shaft section length L_1 (in) */
  primaryLengthIn: number;
  /** Primary / transitioned smaller shaft diameter d (in) */
  smallDiameterIn: number;
  /** Stepped shoulder / larger section length L_2 (in, 0 if uniform shaft) */
  shoulderLengthIn: number;
  /** Larger / initial shaft diameter D (in) */
  largeDiameterIn: number;
  /** Shoulder fillet radius r (in) */
  filletRadiusIn: number;
  /** Operating temperature T_AT (deg F) */
  operatingTempF: number;
  /** Whether shaft includes stress-raising retaining/oil grooves along section */
  hasGrooves: boolean;
  /** Groove depth h (in, used if hasGrooves = true) */
  grooveDepthIn: number;
  /** Groove root radius r_g (in, used if hasGrooves = true) */
  grooveRadiusIn: number;
}

export interface Nswc11ShaftOutput {
  baseFailureRatePerMillionCycles: number;
  failureRatePerMillionCycles: number;
  hourlyFailureRatePerMillionHr: number;
  impliedMeanHours: number;
  transmittedTorqueInLb: number;
  torsionalShearStressPsi: number;
  cantileverDeflectionIn: number;
  dominantDriverLabel: string;
  factors: {
    Cf: number;
    CT: number;
    CDY: number;
    CSCR: number;
    CSCG: number;
    CSC: number;
  };
  validation: ValidationResult;
  traceSteps: TraceStep[];
}

function isPos(val: number): boolean {
  return Number.isFinite(val) && val > 0;
}

function isNonNeg(val: number): boolean {
  return Number.isFinite(val) && val >= 0;
}

function fmt(val: number, decimals = 4): string {
  if (!Number.isFinite(val)) return 'NaN';
  if (Math.abs(val) >= 10000) {
    return val.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }
  if (Math.abs(val) > 0 && Math.abs(val) < 0.0001) {
    return val.toExponential(3);
  }
  return Number(val.toFixed(decimals)).toString();
}

/** NSWC-11 Ch. 20 Table 20-3 (p. 20-10) Shaft Surface Finish Factor C_f (T_S in kpsi) */
export function computeShaftCf(finish: ShaftSurfaceFinish, tensileStrengthKpsi: number): number {
  const ts = tensileStrengthKpsi;
  switch (finish) {
    case 'polished':
      return 1.0;
    case 'ground':
      return 0.89;
    case 'hot-rolled':
      return 0.94 - 0.0046 * ts + 8.37e-6 * ts * ts;
    case 'machined-cold-drawn':
      return 1.07 - 0.0051 * ts + 2.21e-5 * ts * ts - 3.57e-8 * ts * ts * ts;
    case 'forged':
      return 0.75 - 4.06e-3 * ts + 7.58e-6 * ts * ts;
  }
}

/** NSWC-11 Ch. 20 Eq. (20-5) Temperature Multiplying Factor C_T */
export function computeShaftCT(operatingTempF: number): number {
  if (operatingTempF <= 160) return 1.0;
  return (460 + operatingTempF) / 620;
}

/** NSWC-11 Ch. 20 Table 20-4 Groove Stress Concentration Factor C_SC,G */
export function lookupGrooveCSCG(
  hOverD: number,
  hOverR: number
): { value: number; outsideBounds: boolean; blankCell: boolean } {
  const clampedD = Math.min(0.30, Math.max(0.05, hOverD));
  const clampedR = Math.min(8.0, Math.max(0.1, hOverR));
  const outsideBounds = hOverD < 0.05 || hOverD > 0.30 || hOverR < 0.1 || hOverR > 8.0;

  // Find bracketing row indices
  let r0 = 0;
  while (r0 < GROOVE_H_OVER_D.length - 2 && clampedD > GROOVE_H_OVER_D[r0 + 1]) r0++;
  const r1 = r0 + 1;
  const tx = (clampedD - GROOVE_H_OVER_D[r0]) / (GROOVE_H_OVER_D[r1] - GROOVE_H_OVER_D[r0]);

  // Find bracketing column indices
  let c0 = 0;
  while (c0 < GROOVE_H_OVER_R.length - 2 && clampedR > GROOVE_H_OVER_R[c0 + 1]) c0++;
  const c1 = c0 + 1;
  const ty = (clampedR - GROOVE_H_OVER_R[c0]) / (GROOVE_H_OVER_R[c1] - GROOVE_H_OVER_R[c0]);

  const v00 = GROOVE_TABLE[r0][c0];
  const v01 = GROOVE_TABLE[r0][c1];
  const v10 = GROOVE_TABLE[r1][c0];
  const v11 = GROOVE_TABLE[r1][c1];

  if (v00 === null || v01 === null || v10 === null || v11 === null) {
    // Fallback to nearest non-null entry in row/table
    const fallback =
      [v00, v10, v01, v11].find((v): v is number => v !== null) ?? 2.05;
    return { value: fallback, outsideBounds, blankCell: true };
  }

  const top = v00 + ty * (v01 - v00);
  const bot = v10 + ty * (v11 - v10);
  return {
    value: top + tx * (bot - top),
    outsideBounds,
    blankCell: false,
  };
}

export function validateNswc11ShaftLimits(input: Nswc11ShaftInput): ValidationResult {
  const errors: GuardrailMessage[] = [];
  const warnings: GuardrailMessage[] = [];

  if (!isPos(input.smallDiameterIn) || !isPos(input.largeDiameterIn)) {
    errors.push({
      code: 'ERR_SHAFT_DIA',
      severity: 'critical',
      title: 'Invalid Shaft Diameter',
      detail: 'Primary shaft diameter d and shoulder diameter D must both be finite and > 0.',
    });
  }
  if (!isPos(input.tensileStrengthKpsi)) {
    errors.push({
      code: 'ERR_SHAFT_TS',
      severity: 'critical',
      title: 'Invalid Tensile Strength (T_S)',
      detail: 'Shaft ultimate tensile strength T_S must be finite and > 0 kpsi.',
    });
  }
  if (!isPos(input.designCycles)) {
    errors.push({
      code: 'ERR_SHAFT_CYCLES',
      severity: 'critical',
      title: 'Invalid Endurance Cycle Count (N)',
      detail: 'Reference fatigue cycles N must be finite and > 0.',
    });
  }
  if (!isPos(input.rpm) || !isNonNeg(input.transmittedHp)) {
    errors.push({
      code: 'ERR_SHAFT_SPEED_POWER',
      severity: 'critical',
      title: 'Invalid Speed or Power',
      detail: 'Shaft rotational speed must be finite and > 0 RPM and transmitted power >= 0 hp.',
    });
  }
  if (!isPos(input.modulusElasticityMpsi) || !isPos(input.allowableDeflectionIn)) {
    errors.push({
      code: 'ERR_SHAFT_STIFFNESS',
      severity: 'critical',
      title: 'Invalid Modulus (E) or Allowable Deflection (b)',
      detail: 'Modulus of elasticity E and allowable shaft deflection b must be finite and > 0.',
    });
  }
  if (!isPos(input.filletRadiusIn)) {
    errors.push({
      code: 'ERR_SHAFT_FILLET',
      severity: 'critical',
      title: 'Invalid Fillet Radius (r)',
      detail: 'Shoulder fillet radius r must be finite and > 0 in for Eq. (20-10).',
    });
  }
  if (!isPos(input.primaryLengthIn) || !isNonNeg(input.shoulderLengthIn) || !isNonNeg(input.radialLoadLb)) {
    errors.push({
      code: 'ERR_SHAFT_GEOM',
      severity: 'critical',
      title: 'Invalid Shaft Span or Radial Load',
      detail: 'Primary span length must be > 0 in, shoulder length >= 0, and radial force F >= 0 lb.',
    });
  }
  if (!Number.isFinite(input.operatingTempF) || input.operatingTempF <= -459.67) {
    errors.push({
      code: 'ERR_SHAFT_TEMP',
      severity: 'critical',
      title: 'Unphysical Operating Temperature',
      detail: 'Operating temperature must be finite and above absolute zero (-459.67 °F).',
    });
  }
  if (input.hasGrooves && (!isPos(input.grooveDepthIn) || !isPos(input.grooveRadiusIn))) {
    errors.push({
      code: 'ERR_SHAFT_GROOVE',
      severity: 'critical',
      title: 'Invalid Shaft Groove Geometry',
      detail: 'Groove depth h and root radius r must be finite and > 0 when shaft grooves are enabled.',
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  if (input.largeDiameterIn < input.smallDiameterIn) {
    warnings.push({
      code: 'WARN_SHAFT_STEP_INVERSION',
      severity: 'warning',
      title: 'Shoulder Diameter D < Transitioned d',
      detail:
        'Eq. (20-10) yields D/d < 1 when D < d ([VERIFY] note: Fig. 20.2 labels D_L smaller than D_M while text defines D as initial shoulder diameter). Ensure large diameter >= small diameter.',
      metric: `D/d = ${fmt(input.largeDiameterIn / input.smallDiameterIn, 2)}`,
    });
  }

  const cfVal = computeShaftCf(input.surfaceFinish, input.tensileStrengthKpsi);
  if (cfVal <= 0) {
    errors.push({
      code: 'ERR_SHAFT_CF_NEG',
      severity: 'critical',
      title: 'Table 20-3 Surface Finish Polynomial Out of Range',
      detail: `Tensile strength ${fmt(input.tensileStrengthKpsi, 0)} kpsi drives Table 20-3 C_f <= 0. Keep T_S within Table 20-5 steel/alloy bounds (20–240 kpsi).`,
    });
    return { valid: false, errors, warnings };
  }
  if (input.tensileStrengthKpsi < 20 || input.tensileStrengthKpsi > 240) {
    warnings.push({
      code: 'WARN_SHAFT_TS_RANGE',
      severity: 'warning',
      title: 'Tensile Strength Outside Table 20-5 Range',
      detail: 'Table 20-5 covers shaft materials from 20 to 240 kpsi.',
      metric: `T_S = ${fmt(input.tensileStrengthKpsi, 0)} kpsi`,
    });
  }

  if (input.designCycles < 1_000_000) {
    warnings.push({
      code: 'WARN_SHAFT_LOW_CYCLE',
      severity: 'warning',
      title: 'Below High-Cycle Endurance Regime (< 10^6 Cycles)',
      detail:
        'Sec. 20.1 & Fig. 20.1 assume high-cycle operation (>= 10^6 cycles; 10^8 cycles for nonferrous Curve B).',
      metric: `N = ${input.designCycles.toExponential(1)}`,
    });
  }

  if (input.hasGrooves) {
    const hOverD = input.grooveDepthIn / input.smallDiameterIn;
    const hOverR = input.grooveDepthIn / input.grooveRadiusIn;
    const gRes = lookupGrooveCSCG(hOverD, hOverR);
    if (gRes.outsideBounds || gRes.blankCell) {
      warnings.push({
        code: 'WARN_SHAFT_GROOVE_TABLE',
        severity: 'warning',
        title: 'Groove Ratio Outside Populated Table 20-4 Cells',
        detail: `Table 20-4 spans h/D in 0.05–0.30 and h/r in 0.1–8.0 (with 3 blank cells at high h/r). Current h/D=${fmt(
          hOverD,
          3
        )}, h/r=${fmt(hOverR, 2)} was clamped to populated bounds.`,
      });
    }
  }

  // Cantilever check Eq. (20-7)
  const E = input.modulusElasticityMpsi * 1e6;
  const I1 = (Math.PI * Math.pow(input.smallDiameterIn, 4)) / 64;
  const defl = (input.radialLoadLb * Math.pow(input.primaryLengthIn, 3)) / (3 * E * I1);
  if (defl > input.allowableDeflectionIn) {
    warnings.push({
      code: 'WARN_SHAFT_EXCESS_DEFLECTION',
      severity: 'warning',
      title: 'Cantilever Deflection Exceeds Allowable Limit (b)',
      detail: `Single-span cantilever estimate Y = ${fmt(defl, 4)} in exceeds Table 20-6 limit b = ${fmt(
        input.allowableDeflectionIn,
        4
      )} in, accelerating bearing/seal wear.`,
      metric: `Y = ${fmt(defl, 4)} in`,
    });
  }

  if (input.radialLoadLb === 0) {
    warnings.push({
      code: 'WARN_SHAFT_ZERO_RADIAL_LOAD',
      severity: 'warning',
      title: 'Zero Radial Unbalance Force Yields C_DY = 0 (λ_SH = 0)',
      detail: 'NSWC-11 Eq. (20-8) scales linearly with radial load F; enter residual radial/unbalance force for finite deflection prediction.',
    });
  }

  return { valid: true, errors, warnings };
}

export function calculateNswc11Shafts(input: Nswc11ShaftInput): Nswc11ShaftOutput {
  const validation = validateNswc11ShaftLimits(input);
  if (!validation.valid) {
    return {
      baseFailureRatePerMillionCycles: 0,
      failureRatePerMillionCycles: 0,
      hourlyFailureRatePerMillionHr: 0,
      impliedMeanHours: 0,
      transmittedTorqueInLb: 0,
      torsionalShearStressPsi: 0,
      cantileverDeflectionIn: 0,
      dominantDriverLabel: 'Invalid Input',
      factors: { Cf: 1, CT: 1, CDY: 1, CSCR: 1, CSCG: 1, CSC: 2 },
      validation,
      traceSteps: [],
    };
  }

  const E = input.modulusElasticityMpsi * 1e6;
  const torque = (3.96e5 * input.transmittedHp) / (2 * Math.PI * input.rpm);
  const shearPsi = (16 * torque) / (Math.PI * Math.pow(input.smallDiameterIn, 3));

  const I1 = (Math.PI * Math.pow(input.smallDiameterIn, 4)) / 64;
  const I2 = (Math.PI * Math.pow(input.largeDiameterIn, 4)) / 64;
  const cantileverY = (input.radialLoadLb * Math.pow(input.primaryLengthIn, 3)) / (3 * E * I1);

  // Eq. (20-4) corrected to millions of cycles per Fig. 20.1 ('N, Cycles x 10^6')
  const lambdaSHB = 1_000_000 / input.designCycles;
  const Cf = computeShaftCf(input.surfaceFinish, input.tensileStrengthKpsi);
  const CT = computeShaftCT(input.operatingTempF);

  // Eq. (20-8)
  const stiffnessSum =
    Math.pow(input.primaryLengthIn, 3) / I1 +
    (input.shoulderLengthIn > 0 ? Math.pow(input.shoulderLengthIn, 3) / I2 : 0);
  const CDY = ((0.0043 * input.radialLoadLb) / (E * input.allowableDeflectionIn)) * stiffnessSum;

  // Eq. (20-10) & Eq. (20-9)
  const rOverD = input.filletRadiusIn / input.smallDiameterIn;
  const CSCR =
    Math.pow(0.3 / rOverD, 0.2) *
    Math.pow(input.largeDiameterIn / input.smallDiameterIn, 1 - rOverD);
  const CSCG = input.hasGrooves
    ? lookupGrooveCSCG(
        input.grooveDepthIn / input.smallDiameterIn,
        input.grooveDepthIn / input.grooveRadiusIn
      ).value
    : 1.0;
  const CSC = CSCR + CSCG;

  // Eq. (20-3) failures / 10^6 cycles
  const lambdaSHCycles = lambdaSHB * Cf * CT * CDY * CSC;
  // Convert failures / 10^6 cycles -> failures / 10^6 operating hours: multiply by cycles/hr = 60 * RPM
  const hourlyPerMillionHr = lambdaSHCycles * 60 * input.rpm;
  const impliedMeanHours = hourlyPerMillionHr > 0 ? 1_000_000 / hourlyPerMillionHr : Infinity;

  const driverEntries: [string, number][] = [
    ['Stress Concentration Factor', CSC],
    ['Displacement Factor', CDY],
    ['Temperature Factor', CT],
    ['Surface Finish Factor', Cf],
  ];
  driverEntries.sort((a, b) => b[1] - a[1]);
  const topDriver = driverEntries[0];
  const dominantDriverLabel = `${topDriver[0]} (${topDriver[1].toFixed(3)}×)`;

  const steps: TraceStep[] = [
    {
      stepNumber: 1,
      label: 'Transmitted Torque & Shear Stress (T, S_s)',
      formulaSymbolic: 'T = (3.96×10^5 · hp) / (2πN);  S_s = 16T / (πd^3)',
      formulaSubstituted: `T = (3.96e5 × ${fmt(input.transmittedHp, 2)}) / (2π × ${input.rpm}) = ${fmt(
        torque,
        1
      )} in·lb;  S_s = ${fmt(shearPsi, 0)} psi`,
      resultFormatted: fmt(shearPsi, 0),
      unit: 'psi (S_s)',
      referenceNote: 'NSWC-11 Eqs. (20-1) & (20-2)',
    },
    {
      stepNumber: 2,
      label: 'Base Shaft Failure Rate (λ_SH,B)',
      formulaSymbolic: 'λ_SH,B = 1 / N_(10^6 cycles) = 10^6 / N_cycles',
      formulaSubstituted: `λ_SH,B = 10^6 / ${input.designCycles.toExponential(2)}`,
      resultFormatted: fmt(lambdaSHB, 5),
      unit: 'failures / 10^6 cycles',
      referenceNote: 'NSWC-11 Eq. (20-4) & Fig. 20.1 (millions of cycles)',
    },
    {
      stepNumber: 3,
      label: 'Finish & Temperature Factors (C_f, C_T)',
      formulaSymbolic: 'C_f(Table 20-3 at T_S);  C_T = (460 + T_AT)/620 (if > 160°F)',
      formulaSubstituted: `C_f(${input.surfaceFinish}, ${fmt(input.tensileStrengthKpsi, 0)} kpsi) = ${fmt(
        Cf,
        4
      )};  C_T(${fmt(input.operatingTempF, 0)}°F) = ${fmt(CT, 4)}`,
      resultFormatted: fmt(Cf * CT, 4),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Table 20-3 & Eq. (20-5)',
    },
    {
      stepNumber: 4,
      label: 'Shaft Displacement Factor (C_DY)',
      formulaSymbolic: 'C_DY = (0.0043 · F / (E · b)) · (L_1^3 / I_1 + L_2^3 / I_2)',
      formulaSubstituted: `C_DY = (0.0043 × ${fmt(input.radialLoadLb, 1)} / (${fmt(
        input.modulusElasticityMpsi,
        1
      )}e6 × ${fmt(input.allowableDeflectionIn, 4)})) × (${fmt(stiffnessSum, 1)})`,
      resultFormatted: fmt(CDY, 5),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Eq. (20-8) & Table 20-6',
    },
    {
      stepNumber: 5,
      label: 'Stress Concentration Factor (C_SC)',
      formulaSymbolic: 'C_SC = C_SC,R + C_SC,G;  C_SC,R = (0.3/(r/d))^0.2 · (D/d)^(1-r/d)',
      formulaSubstituted: `C_SC = ${fmt(CSCR, 4)} + ${fmt(CSCG, 4)}`,
      resultFormatted: fmt(CSC, 4),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Eqs. (20-9), (20-10) & Table 20-4',
    },
    {
      stepNumber: 6,
      label: 'Shaft Failure Rate (λ_SH, λ_hr)',
      formulaSymbolic: 'λ_SH = λ_SH,B · C_f · C_T · C_DY · C_SC;  λ_hr = λ_SH · 60 · RPM',
      formulaSubstituted: `λ_SH = ${fmt(lambdaSHB, 4)} × ${fmt(Cf, 4)} × ${fmt(CT, 3)} × ${fmt(
        CDY,
        4
      )} × ${fmt(CSC, 4)} = ${fmt(lambdaSHCycles, 5)} /10^6 cyc;  λ_hr = ${fmt(
        hourlyPerMillionHr,
        3
      )}`,
      resultFormatted: fmt(hourlyPerMillionHr, 3),
      unit: 'failures / 10^6 hr',
      referenceNote: 'NSWC-11 Ch. 20 Eq. (20-3) converted via 60·RPM',
    },
  ];

  return {
    baseFailureRatePerMillionCycles: lambdaSHB,
    failureRatePerMillionCycles: lambdaSHCycles,
    hourlyFailureRatePerMillionHr: hourlyPerMillionHr,
    impliedMeanHours,
    transmittedTorqueInLb: torque,
    torsionalShearStressPsi: shearPsi,
    cantileverDeflectionIn: cantileverY,
    dominantDriverLabel,
    factors: { Cf, CT, CDY, CSCR, CSCG, CSC },
    validation,
    traceSteps: steps,
  };
}

export const nswc11ShaftsModel: ModelModule<Nswc11ShaftInput, Nswc11ShaftOutput> = {
  version: '1.0.0',
  referenceId: 'shafts',
  assumptions: [
    'Models rotating circular shafts & spindles transmitting constant rotational torque (Eq. 20-1) under completely reversed bending loads (Sec. 20.4).',
    'Eq. (20-4) base failure rate is scaled to failures/10^6 cycles per Fig. 20.1 and converted to hourly rate via 60 × RPM for cross-module MTTF comparability.',
    'Large reciprocating shock loads (e.g., piston engines/compressors) and operation near critical whirling speeds require separate dynamic analysis.',
  ],
  validateLimits: validateNswc11ShaftLimits,
  calculate: calculateNswc11Shafts,
  traceSteps: (input) => calculateNswc11Shafts(input).traceSteps,
};
