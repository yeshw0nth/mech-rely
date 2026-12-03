import type {
  GuardrailMessage,
  ModelModule,
  TraceStep,
  ValidationResult,
} from './types';

export type FastenerLoadType = 'axial' | 'bending' | 'torsion-shear';
export type FastenerImpactCategory = 'light' | 'medium' | 'heavy' | 'very-heavy';
export type FastenerVibrationMode = 'normal' | 'high';
export type FastenerThreadProcess = 'rolled' | 'cut';

export interface FastenerGradeSpec {
  id: string;
  label: string;
  minDiaIn: number;
  maxDiaIn: number;
  proofLoadKpsi: number;
  defaultUtsKpsi: number;
  saeBracket: '0-2' | '4-8';
  lambdaFB: number;
}

/** NSWC-11 Chapter 16 Table 16-5 (p. 16-19) Fastener Base Failure Rate */
export const FASTENER_GRADE_TABLE: FastenerGradeSpec[] = [
  { id: 'sae-1', label: 'SAE Grade 1 (1/4–1.5 in, 33 kpsi)', minDiaIn: 0.25, maxDiaIn: 1.5, proofLoadKpsi: 33, defaultUtsKpsi: 60, saeBracket: '0-2', lambdaFB: 0.260 },
  { id: 'sae-2-sm', label: 'SAE Grade 2 (1/4–3/4 in, 55 kpsi)', minDiaIn: 0.25, maxDiaIn: 0.75, proofLoadKpsi: 55, defaultUtsKpsi: 74, saeBracket: '0-2', lambdaFB: 0.156 },
  { id: 'sae-2-lg', label: 'SAE Grade 2 (3/4–1.5 in, 33 kpsi)', minDiaIn: 0.75, maxDiaIn: 1.5, proofLoadKpsi: 33, defaultUtsKpsi: 60, saeBracket: '0-2', lambdaFB: 0.260 },
  { id: 'sae-4', label: 'SAE Grade 4 (1/4–1.5 in, 65 kpsi)', minDiaIn: 0.25, maxDiaIn: 1.5, proofLoadKpsi: 65, defaultUtsKpsi: 115, saeBracket: '4-8', lambdaFB: 0.132 },
  { id: 'sae-5-sm', label: 'SAE Grade 5 (1/4–1 in, 85 kpsi)', minDiaIn: 0.25, maxDiaIn: 1.0, proofLoadKpsi: 85, defaultUtsKpsi: 120, saeBracket: '4-8', lambdaFB: 0.101 },
  { id: 'sae-5-md', label: 'SAE Grade 5 (1–1.5 in, 74 kpsi)', minDiaIn: 1.0, maxDiaIn: 1.5, proofLoadKpsi: 74, defaultUtsKpsi: 105, saeBracket: '4-8', lambdaFB: 0.116 },
  { id: 'sae-5-lg', label: 'SAE Grade 5 (1.5–3 in, 55 kpsi)', minDiaIn: 1.5, maxDiaIn: 3.0, proofLoadKpsi: 55, defaultUtsKpsi: 90, saeBracket: '4-8', lambdaFB: 0.156 },
  { id: 'sae-7', label: 'SAE Grade 7 (1/4–1.5 in, 105 kpsi)', minDiaIn: 0.25, maxDiaIn: 1.5, proofLoadKpsi: 105, defaultUtsKpsi: 133, saeBracket: '4-8', lambdaFB: 0.082 },
  { id: 'sae-8', label: 'SAE Grade 8 (1/4–1.5 in, 120 kpsi)', minDiaIn: 0.25, maxDiaIn: 1.5, proofLoadKpsi: 120, defaultUtsKpsi: 150, saeBracket: '4-8', lambdaFB: 0.072 },
  { id: 'iso-4.6', label: 'ISO Class 4.6 (≤1.5 in, 33 kpsi)', minDiaIn: 0.1, maxDiaIn: 1.5, proofLoadKpsi: 33, defaultUtsKpsi: 58, saeBracket: '0-2', lambdaFB: 0.260 },
  { id: 'iso-5.8', label: 'ISO Class 5.8 (≤1.5 in, 55 kpsi)', minDiaIn: 0.1, maxDiaIn: 1.5, proofLoadKpsi: 55, defaultUtsKpsi: 75, saeBracket: '0-2', lambdaFB: 0.156 },
  { id: 'iso-8.8', label: 'ISO Class 8.8 (≤1.5 in, 85 kpsi)', minDiaIn: 0.1, maxDiaIn: 1.5, proofLoadKpsi: 85, defaultUtsKpsi: 116, saeBracket: '4-8', lambdaFB: 0.101 },
  { id: 'iso-10.9', label: 'ISO Class 10.9 (≤1.5 in, 120 kpsi)', minDiaIn: 0.1, maxDiaIn: 1.5, proofLoadKpsi: 120, defaultUtsKpsi: 151, saeBracket: '4-8', lambdaFB: 0.072 },
  { id: 'astm-a325-sm', label: 'ASTM A325 (1/2–1 in, 85 kpsi)', minDiaIn: 0.5, maxDiaIn: 1.0, proofLoadKpsi: 85, defaultUtsKpsi: 120, saeBracket: '4-8', lambdaFB: 0.101 },
  { id: 'astm-a325-lg', label: 'ASTM A325 (1.125–1.5 in, 74 kpsi)', minDiaIn: 1.125, maxDiaIn: 1.5, proofLoadKpsi: 74, defaultUtsKpsi: 105, saeBracket: '4-8', lambdaFB: 0.116 },
  { id: 'astm-a354-bb-sm', label: 'ASTM A354 BB (1/4–2.5 in, 80 kpsi)', minDiaIn: 0.25, maxDiaIn: 2.5, proofLoadKpsi: 80, defaultUtsKpsi: 105, saeBracket: '4-8', lambdaFB: 0.107 },
  { id: 'astm-a354-bb-lg', label: 'ASTM A354 BB (2.75–4 in, 75 kpsi)', minDiaIn: 2.75, maxDiaIn: 4.0, proofLoadKpsi: 75, defaultUtsKpsi: 100, saeBracket: '4-8', lambdaFB: 0.114 },
  { id: 'astm-a354-bc-sm', label: 'ASTM A354 BC (1/4–2.5 in, 105 kpsi)', minDiaIn: 0.25, maxDiaIn: 2.5, proofLoadKpsi: 105, defaultUtsKpsi: 125, saeBracket: '4-8', lambdaFB: 0.082 },
  { id: 'astm-a354-bc-lg', label: 'ASTM A354 BC (2.75–4 in, 95 kpsi)', minDiaIn: 2.75, maxDiaIn: 4.0, proofLoadKpsi: 95, defaultUtsKpsi: 115, saeBracket: '4-8', lambdaFB: 0.090 },
  { id: 'astm-a354-bd', label: 'ASTM A354 BD (1/4–1.5 in, 120 kpsi)', minDiaIn: 0.25, maxDiaIn: 1.5, proofLoadKpsi: 120, defaultUtsKpsi: 150, saeBracket: '4-8', lambdaFB: 0.072 },
  { id: 'astm-a490', label: 'ASTM A490 (1/2–1.5 in, 120 kpsi)', minDiaIn: 0.5, maxDiaIn: 1.5, proofLoadKpsi: 120, defaultUtsKpsi: 150, saeBracket: '4-8', lambdaFB: 0.072 },
];

/** NSWC-11 Chapter 16 Table 16-3 (p. 16-17) Typical Torque Coefficients */
export const FASTENER_COATING_PRESETS: { label: string; torqueCoeffC: number }[] = [
  { label: 'Mild / Alloy Steel on Steel (c = 0.20)', torqueCoeffC: 0.20 },
  { label: 'Machine Oil (c = 0.21)', torqueCoeffC: 0.21 },
  { label: 'Black Oxide (c = 0.18)', torqueCoeffC: 0.18 },
  { label: 'Zinc Plate, Dry (c = 0.30)', torqueCoeffC: 0.30 },
  { label: 'Zinc Plate, Waxed (c = 0.29)', torqueCoeffC: 0.29 },
  { label: 'Stainless Steel on Mild/Alloy Steel (c = 0.30)', torqueCoeffC: 0.30 },
  { label: 'Moly Paste or Grease (c = 0.13)', torqueCoeffC: 0.13 },
  { label: 'Solid Film PTFE (c = 0.12)', torqueCoeffC: 0.12 },
];

/** NSWC-11 Chapter 16 Table 16-7 (p. 16-20) Impact Multiplying Factor C_I */
export const FASTENER_IMPACT_TABLE: Record<
  FastenerImpactCategory,
  Record<FastenerVibrationMode, number>
> = {
  light: { normal: 1.00, high: 1.50 },
  medium: { normal: 1.25, high: 1.88 },
  heavy: { normal: 1.67, high: 2.50 },
  'very-heavy': { normal: 2.50, high: 3.75 },
};

/** NSWC-11 Chapter 16 Table 16-8 (p. 16-21) Thread Factor C_K */
export const FASTENER_THREAD_CK_TABLE: Record<
  '0-2' | '4-8',
  Record<FastenerThreadProcess, number>
> = {
  '0-2': { rolled: 2.2, cut: 2.8 },
  '4-8': { rolled: 3.0, cut: 3.8 },
};

export interface Nswc11FastenerInput {
  designation?: string;
  gradeId: string;
  /** Major diameter d (in) */
  majorDiameterIn: number;
  /** Threads per inch N (for Eq. 16-3 tensile stress area check) */
  threadsPerInch: number;
  /** Clamped grip / engagement length L_E (in) */
  effectiveLengthIn: number;
  /** Applied assembly torque T (in-lb) for Eq. 16-1 preload check */
  appliedTorqueInLb: number;
  /** Torque coefficient c (Table 16-3) */
  torqueCoefficientC: number;
  /** Operating temperature T_O (deg F) */
  operatingTempF: number;
  /** Ultimate tensile strength sigma_T,ult (kpsi) for Table 16-6 C_L check */
  ultimateStrengthKpsi: number;
  loadType: FastenerLoadType;
  impactCategory: FastenerImpactCategory;
  vibrationMode: FastenerVibrationMode;
  threadProcess: FastenerThreadProcess;
  /** When true (default for Table 16-5), C_SZ = 1.0 per Sec. 16.4.1; when false (raw S-N adjustment), applies Eq. (16-7) for bending/torsion */
  useTableStandardSize: boolean;
  /** Optional custom lambda_F,B override (failures/10^6 hr) */
  customBaseFailureRatePerMillionHr?: number;
}

export interface Nswc11FastenerOutput {
  baseFailureRateLambdaB: number;
  failureRatePerMillionHours: number;
  impliedMeanHours: number;
  tensileStressAreaIn2: number;
  initialPreloadLb: number;
  preloadStressKpsi: number;
  proofLoadKpsi: number;
  proofUtilizationPercent: number;
  dominantDriverLabel: string;
  factors: {
    CSZ: number;
    CL: number;
    CT: number;
    CI: number;
    CK: number;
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
  if (Math.abs(val) > 0 && Math.abs(val) < 0.001) {
    return val.toExponential(3);
  }
  return Number(val.toFixed(decimals)).toString();
}

export function getGradeSpec(gradeId: string): FastenerGradeSpec {
  return (
    FASTENER_GRADE_TABLE.find((g) => g.id === gradeId) ??
    FASTENER_GRADE_TABLE.find((g) => g.id === 'iso-8.8')!
  );
}

export function computeFastenerCT(operatingTempF: number): number {
  if (operatingTempF <= 160) return 1.0;
  return (460 + operatingTempF) / 620;
}

export function computeFastenerCSZ(
  loadType: FastenerLoadType,
  majorDiameterIn: number,
  useTableStandardSize: boolean
): number {
  if (useTableStandardSize || loadType === 'axial') return 1.0;
  return Math.pow((0.37 * majorDiameterIn) / 0.3, -0.1133);
}

export function computeFastenerCL(
  loadType: FastenerLoadType,
  ultimateStrengthKpsi: number
): number {
  if (loadType === 'axial') {
    return ultimateStrengthKpsi <= 220 ? 1.09 : 1.0;
  }
  if (loadType === 'bending') return 1.0;
  return 1.72;
}

export function validateNswc11FastenerLimits(input: Nswc11FastenerInput): ValidationResult {
  const errors: GuardrailMessage[] = [];
  const warnings: GuardrailMessage[] = [];
  const grade = getGradeSpec(input.gradeId);

  if (!isPos(input.majorDiameterIn)) {
    errors.push({
      code: 'ERR_FASTENER_DIA',
      severity: 'critical',
      title: 'Invalid Bolt Diameter (d)',
      detail: 'Major bolt diameter d must be finite and strictly greater than 0.',
    });
  }
  if (!isPos(input.threadsPerInch) || input.majorDiameterIn - 0.9743 / input.threadsPerInch <= 0) {
    errors.push({
      code: 'ERR_FASTENER_TPI',
      severity: 'critical',
      title: 'Invalid Thread Pitch / Stress Area',
      detail: 'Thread pitch must be finite and yield positive tensile stress area A_s (d > 0.9743 / N).',
    });
  }
  if (!isPos(input.effectiveLengthIn)) {
    errors.push({
      code: 'ERR_FASTENER_LENGTH',
      severity: 'critical',
      title: 'Invalid Effective Grip Length (L_E)',
      detail: 'Effective fastener grip length L_E must be finite and > 0.',
    });
  }
  if (!isPos(input.ultimateStrengthKpsi)) {
    errors.push({
      code: 'ERR_FASTENER_UTS',
      severity: 'critical',
      title: 'Invalid Ultimate Tensile Strength (UTS)',
      detail: 'Fastener ultimate tensile strength must be finite and > 0 kpsi.',
    });
  }
  if (!isPos(input.torqueCoefficientC) || !isNonNeg(input.appliedTorqueInLb)) {
    errors.push({
      code: 'ERR_FASTENER_TORQUE',
      severity: 'critical',
      title: 'Invalid Assembly Torque or Coefficient',
      detail: 'Torque coefficient c must be > 0 and applied torque T must be finite and >= 0.',
    });
  }
  if (!Number.isFinite(input.operatingTempF) || input.operatingTempF <= -459.67) {
    errors.push({
      code: 'ERR_FASTENER_TEMP',
      severity: 'critical',
      title: 'Unphysical Operating Temperature',
      detail: 'Operating temperature must be finite and above absolute zero (-459.67 °F).',
    });
  }
  if (
    input.customBaseFailureRatePerMillionHr !== undefined &&
    !isPos(input.customBaseFailureRatePerMillionHr)
  ) {
    errors.push({
      code: 'ERR_FASTENER_LAMBDA_B',
      severity: 'critical',
      title: 'Invalid Base Failure Rate',
      detail: 'Custom base failure rate λ_F,B must be finite and > 0.',
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  if (
    input.majorDiameterIn < grade.minDiaIn - 1e-4 ||
    input.majorDiameterIn > grade.maxDiaIn + 1e-4
  ) {
    warnings.push({
      code: 'WARN_FASTENER_DIA_RANGE',
      severity: 'warning',
      title: 'Diameter Outside Table 16-5 Band',
      detail: `${grade.label} is tabulated for ${grade.minDiaIn}–${grade.maxDiaIn} in (${(
        grade.minDiaIn * 25.4
      ).toFixed(1)}–${(grade.maxDiaIn * 25.4).toFixed(1)} mm). Current diameter is ${fmt(
        input.majorDiameterIn,
        3
      )} in.`,
      metric: `d = ${fmt(input.majorDiameterIn, 3)} in`,
    });
  }

  if (!input.useTableStandardSize && input.loadType !== 'axial' && input.majorDiameterIn > 2.0) {
    warnings.push({
      code: 'WARN_FASTENER_CSZ_LIMIT',
      severity: 'warning',
      title: 'Size Factor d > 2.0 in Limit (Eq. 16-7)',
      detail:
        'NSWC-11 Section 16.4.1 states Eq. (16-7) applies to fasteners of 2 inches diameter or less.',
      metric: `d = ${fmt(input.majorDiameterIn, 2)} in`,
    });
  }

  if (input.operatingTempF > 400) {
    warnings.push({
      code: 'WARN_FASTENER_THERMAL_PRELOAD',
      severity: input.operatingTempF >= 600 ? 'critical' : 'warning',
      title:
        input.operatingTempF >= 600
          ? 'Stress Relaxation Regime (T_O >= 600 °F)'
          : 'Elevated Thermal Preload Shift (T_O > 400 °F)',
      detail:
        input.operatingTempF >= 600
          ? 'Sec. 16.3.2 Fig. 16.2 notes significant 1000-hr stress relaxation above 600 °F; Eq. (16-2) K_SR and differential expansion correction are required.'
          : 'Sec. 16.3.2 requires ambient preload compensation (Eq. 16-2) when operating above 400 °F due to E_1/E_2 shift and joint/bolt expansion.',
      metric: `${fmt(input.operatingTempF, 0)} °F`,
    });
  }

  if (input.ultimateStrengthKpsi > 160) {
    warnings.push({
      code: 'WARN_FASTENER_HYDROGEN_EMBRITTLEMENT',
      severity: 'warning',
      title: 'Hydrogen Embrittlement Risk (> 160 ksi Steel)',
      detail:
        'Sec. 16.2.1 warns high-strength steel fasteners (> 160 ksi) with zinc/cadmium electroplating require post-plate baking or mechanical plating to avoid brittle fracture.',
      metric: `UTS = ${fmt(input.ultimateStrengthKpsi, 0)} ksi`,
    });
  }

  const area = 0.7854 * Math.pow(input.majorDiameterIn - 0.9743 / input.threadsPerInch, 2);
  const preloadLb = input.appliedTorqueInLb / (input.majorDiameterIn * input.torqueCoefficientC);
  const preloadKpsi = preloadLb / area / 1000;
  const proofPct = (preloadKpsi / grade.proofLoadKpsi) * 100;

  if (proofPct > 95) {
    warnings.push({
      code: 'WARN_FASTENER_OVER_TORQUE',
      severity: 'critical',
      title: 'Over-Torque / Proof Load Exceedance Risk',
      detail: `Calculated preload stress (${fmt(preloadKpsi, 1)} ksi) reaches ${proofPct.toFixed(
        0
      )}% of ${grade.proofLoadKpsi} ksi proof load, risking shank yielding or thread stripping (Table 16-1).`,
      metric: `${proofPct.toFixed(0)}% Proof`,
    });
  } else if (input.appliedTorqueInLb > 0 && proofPct < 30) {
    warnings.push({
      code: 'WARN_FASTENER_UNDER_TORQUE',
      severity: 'warning',
      title: 'Low Assembly Preload (< 30% Proof)',
      detail:
        'Low preload increases joint separation and self-loosening/fatigue susceptibility under cyclic vibration (Table 16-1 & Sec. 16.2.4).',
      metric: `${proofPct.toFixed(0)}% Proof`,
    });
  }

  return { valid: true, errors, warnings };
}

export function calculateNswc11Fasteners(input: Nswc11FastenerInput): Nswc11FastenerOutput {
  const validation = validateNswc11FastenerLimits(input);
  const grade = getGradeSpec(input.gradeId);

  if (!validation.valid) {
    return {
      baseFailureRateLambdaB: 0,
      failureRatePerMillionHours: 0,
      impliedMeanHours: 0,
      tensileStressAreaIn2: 0,
      initialPreloadLb: 0,
      preloadStressKpsi: 0,
      proofLoadKpsi: grade.proofLoadKpsi,
      proofUtilizationPercent: 0,
      dominantDriverLabel: 'Invalid Input',
      factors: { CSZ: 1, CL: 1, CT: 1, CI: 1, CK: 1 },
      validation,
      traceSteps: [],
    };
  }

  const area = 0.7854 * Math.pow(input.majorDiameterIn - 0.9743 / input.threadsPerInch, 2);
  const preloadLb = input.appliedTorqueInLb / (input.majorDiameterIn * input.torqueCoefficientC);
  const preloadKpsi = preloadLb / area / 1000;
  const proofUtilPct = (preloadKpsi / grade.proofLoadKpsi) * 100;

  const lambdaFB =
    input.customBaseFailureRatePerMillionHr !== undefined
      ? input.customBaseFailureRatePerMillionHr
      : grade.lambdaFB;

  const CSZ = computeFastenerCSZ(
    input.loadType,
    input.majorDiameterIn,
    input.useTableStandardSize
  );
  const CL = computeFastenerCL(input.loadType, input.ultimateStrengthKpsi);
  const CT = computeFastenerCT(input.operatingTempF);
  const CI = FASTENER_IMPACT_TABLE[input.impactCategory][input.vibrationMode];
  const CK = FASTENER_THREAD_CK_TABLE[grade.saeBracket][input.threadProcess];

  const lambdaF = lambdaFB * CSZ * CL * CT * CI * CK;

  const driverEntries: [string, number][] = [
    ['Thread Concentration Factor', CK],
    ['Impact / Vibration Factor', CI],
    ['Load Mode Factor', CL],
    ['Operating Temperature Factor', CT],
    ['Size Adjustment Factor', CSZ],
  ];
  driverEntries.sort((a, b) => b[1] - a[1]);
  const topDriver = driverEntries[0];
  const dominantDriverLabel = `${topDriver[0]} (${topDriver[1].toFixed(2)}×)`;

  const steps: TraceStep[] = [
    {
      stepNumber: 1,
      label: 'Tensile Area & Base Rate (A_s, λ_F,B)',
      formulaSymbolic: 'A_s = 0.7854 · (d - 0.9743/N)^2;  F_i = T / (d · c)',
      formulaSubstituted: `A_s = 0.7854·(${fmt(input.majorDiameterIn, 4)} - 0.9743/${fmt(
        input.threadsPerInch,
        2
      )})^2 = ${fmt(area, 4)} in²;  λ_F,B = ${fmt(lambdaFB, 3)}`,
      resultFormatted: fmt(lambdaFB, 3),
      unit: 'failures / 10^6 hr',
      referenceNote: `NSWC-11 Eqs. (16-1), (16-3) & Table 16-5 (${grade.label})`,
    },
    {
      stepNumber: 2,
      label: 'Size Multiplying Factor (C_SZ)',
      formulaSymbolic:
        input.useTableStandardSize || input.loadType === 'axial'
          ? 'C_SZ = 1.0 (Standard Grade / Axial Load)'
          : 'C_SZ = (0.370 · d / 0.3)^-0.1133',
      formulaSubstituted:
        input.useTableStandardSize || input.loadType === 'axial'
          ? 'C_SZ = 1.0 (Table 16-5 / Eq. 16-8)'
          : `C_SZ = (0.370 × ${fmt(input.majorDiameterIn, 4)} / 0.3)^-0.1133`,
      resultFormatted: fmt(CSZ, 4),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Sec. 16.4.1 Eqs. (16-7) & (16-8)',
    },
    {
      stepNumber: 3,
      label: 'Alternate Loading Factor (C_L)',
      formulaSymbolic: 'C_L = f(Load Type, σ_T,ult) from Table 16-6',
      formulaSubstituted: `Load = ${input.loadType}, UTS = ${fmt(input.ultimateStrengthKpsi, 0)} kpsi => C_L = ${fmt(
        CL,
        2
      )}`,
      resultFormatted: fmt(CL, 2),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Sec. 16.4.2 & Table 16-6',
    },
    {
      stepNumber: 4,
      label: 'Temperature Multiplying Factor (C_T)',
      formulaSymbolic:
        input.operatingTempF > 160 ? 'C_T = (460 + T_O) / 620' : 'C_T = 1.0 (T_O <= 160 °F)',
      formulaSubstituted:
        input.operatingTempF > 160
          ? `C_T = (460 + ${fmt(input.operatingTempF, 1)}) / 620`
          : `C_T = 1.0 (T_O = ${fmt(input.operatingTempF, 1)} °F)`,
      resultFormatted: fmt(CT, 4),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Sec. 16.4.3 Eq. (16-9)',
    },
    {
      stepNumber: 5,
      label: 'Impact & Thread Factors (C_I, C_K)',
      formulaSymbolic: 'C_I (Table 16-7) · C_K (Table 16-8)',
      formulaSubstituted: `C_I(${input.impactCategory}/${input.vibrationMode}) = ${fmt(
        CI,
        2
      )};  C_K(Grade ${grade.saeBracket}, ${input.threadProcess}) = ${fmt(CK, 1)}`,
      resultFormatted: fmt(CI * CK, 3),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Tables 16-7 & 16-8',
    },
    {
      stepNumber: 6,
      label: 'Predicted Fastener Failure Rate (λ_F)',
      formulaSymbolic: 'λ_F = λ_F,B · C_SZ · C_L · C_T · C_I · C_K',
      formulaSubstituted: `λ_F = ${fmt(lambdaFB, 3)} × ${fmt(CSZ, 3)} × ${fmt(CL, 2)} × ${fmt(
        CT,
        3
      )} × ${fmt(CI, 2)} × ${fmt(CK, 1)}`,
      resultFormatted: fmt(lambdaF, 4),
      unit: 'failures / 10^6 hr',
      referenceNote: 'NSWC-11 Ch. 16 Eq. (16-6)',
    },
  ];

  return {
    baseFailureRateLambdaB: lambdaFB,
    failureRatePerMillionHours: lambdaF,
    impliedMeanHours: lambdaF > 0 ? 1_000_000 / lambdaF : Infinity,
    tensileStressAreaIn2: area,
    initialPreloadLb: preloadLb,
    preloadStressKpsi: preloadKpsi,
    proofLoadKpsi: grade.proofLoadKpsi,
    proofUtilizationPercent: proofUtilPct,
    dominantDriverLabel,
    factors: { CSZ, CL, CT, CI, CK },
    validation,
    traceSteps: steps,
  };
}

export const nswc11FastenersModel: ModelModule<Nswc11FastenerInput, Nswc11FastenerOutput> = {
  version: '1.0.0',
  referenceId: 'fasteners-threaded',
  assumptions: [
    'Failure rate model applies to externally & internally threaded steel/alloy fasteners (bolts, screws, studs, nuts) under static preload plus cyclic dynamic service loads.',
    'Table 16-5 standard grade base rates assume axial loading and set C_SZ = 1.0; Table 16-8 thread stress risers reflect ~85% of fatigue failures occurring in the thread root.',
    'Excludes rivets/pins (Ch. 23) and assumes post-plate baking or mechanical plating on electroplated steels > 160 ksi to prevent hydrogen embrittlement.',
  ],
  validateLimits: validateNswc11FastenerLimits,
  calculate: calculateNswc11Fasteners,
  traceSteps: (input) => calculateNswc11Fasteners(input).traceSteps,
};
