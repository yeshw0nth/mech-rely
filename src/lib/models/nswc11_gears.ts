import type {
  GuardrailMessage,
  ModelModule,
  TraceStep,
  ValidationResult,
} from './types';

export type GearModelKind = 'gear' | 'spline';

/** NSWC-11 Chapter 8 Table 8-1 (p. 8-19) Typical AGMA Service Factor, C_GV */
export const AGMA_SERVICE_FACTOR_TABLE: Record<
  'uniform' | 'medium-shock' | 'heavy-shock',
  Record<'uniform' | 'medium-shock' | 'heavy-shock', number>
> = {
  uniform: { uniform: 1.0, 'medium-shock': 1.25, 'heavy-shock': 1.75 },
  'medium-shock': { uniform: 1.25, 'medium-shock': 1.5, 'heavy-shock': 2.0 },
  'heavy-shock': { uniform: 1.5, 'medium-shock': 1.75, 'heavy-shock': 2.25 },
};

export interface Nswc11GearInput {
  designation?: string;
  modelKind: GearModelKind;
  /** Operating speed V_o (RPM) */
  operatingSpeedRpm: number;
  /** Design speed V_d (RPM) */
  designSpeedRpm: number;
  /** Operating load L_O (lbs) — Gear model */
  operatingLoadLbs: number;
  /** Design load L_D (lbs) — Gear model */
  designLoadLbs: number;
  /** Misalignment angle A_E (degrees in UI; converted to rad for Eq. 8-7 / 8-12) */
  misalignmentDeg: number;
  /** Specification lubricant viscosity nu_O (lb-min/in^2) */
  specViscosityLbMinIn2: number;
  /** Actual lubricant viscosity nu_L (lb-min/in^2) */
  usedViscosityLbMinIn2: number;
  /** Operating temperature T_AT (deg F) */
  operatingTempF: number;
  /** AGMA service factor C_GV (Table 8-1: 1.00 to 2.25) */
  agmaServiceFactorCGV: number;
  /** Optional manufacturer base failure rate lambda_G,B (failures/10^6 hr); if omitted, uses default 10^8 rev design life */
  baseFailureRateOverridePerMillionHr?: number;
  /** Design life in revolutions when computing default base rate (default 1e8 rev per Sec. 8.4) */
  designLifeRevolutions: number;
  /** Spline length G_L (in) — Spline model */
  splineLengthIn: number;
  /** Spline diameter G_D (in) — Spline model */
  splineDiameterIn: number;
  /** Torque G_T (in-lbs) — Spline model */
  splineTorqueInLbs: number;
  /** Tooth hardness Brinell G_B (lbs/in^2) — Spline model */
  toothHardnessPsi: number;
}

export interface Nswc11GearOutput {
  baseFailureRateLambdaB: number;
  /** Gear: failures/10^6 operating hr; Spline: failures/10^6 rev (with hourly equivalent computed alongside) */
  primaryFailureRate: number;
  primaryUnit: string;
  hourlyFailureRatePerMillionHr: number;
  impliedMeanHours: number;
  splineLoadFactorPhi: number | null;
  splineLifeRevolutionsTheta: number | null;
  factors: {
    CGS: number;
    CGP?: number;
    CGA?: number;
    CGL: number;
    CGT: number;
    CGV: number;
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

function fmt(value: number, decimals = 4): string {
  if (!Number.isFinite(value)) return 'NaN';
  if (Math.abs(value) >= 10000) {
    return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }
  if (Math.abs(value) > 0 && Math.abs(value) < 0.001) {
    return value.toExponential(3);
  }
  return Number(value.toFixed(decimals)).toString();
}

export function computeGearCGT(operatingTempF: number): number {
  if (operatingTempF <= 160) return 1.0;
  return (460 + operatingTempF) / 620;
}

export function validateNswc11GearLimits(input: Nswc11GearInput): ValidationResult {
  const errors: GuardrailMessage[] = [];
  const warnings: GuardrailMessage[] = [];

  if (!isPos(input.operatingSpeedRpm) || !isPos(input.designSpeedRpm)) {
    errors.push({
      code: 'ERR_GEAR_SPEED',
      severity: 'critical',
      title: 'Invalid Speed (V_o or V_d)',
      detail: 'Operating speed V_o and design speed V_d must be finite and > 0 RPM.',
    });
  }
  if (!isPos(input.specViscosityLbMinIn2) || !isPos(input.usedViscosityLbMinIn2)) {
    errors.push({
      code: 'ERR_GEAR_VISC',
      severity: 'critical',
      title: 'Invalid Lubricant Viscosity',
      detail: 'Specification viscosity ν_O and used viscosity ν_L must be finite and > 0 lb-min/in².',
    });
  }
  if (!Number.isFinite(input.operatingTempF) || input.operatingTempF <= -459.67) {
    errors.push({
      code: 'ERR_GEAR_TEMP',
      severity: 'critical',
      title: 'Invalid Operating Temperature (T_AT)',
      detail: 'Operating temperature must be finite and above absolute zero (-459.67 °F).',
    });
  }
  if (!isPos(input.agmaServiceFactorCGV)) {
    errors.push({
      code: 'ERR_GEAR_CGV',
      severity: 'critical',
      title: 'Invalid AGMA Service Factor (C_GV)',
      detail: 'AGMA service factor C_GV must be finite and > 0.',
    });
  }

  if (input.modelKind === 'gear') {
    if (!isPos(input.operatingLoadLbs) || !isPos(input.designLoadLbs)) {
      errors.push({
        code: 'ERR_GEAR_LOAD',
        severity: 'critical',
        title: 'Invalid Gear Load (L_O or L_D)',
        detail: 'Operating load L_O and design load L_D must be finite and > 0 lbs.',
      });
    }
    if (!isNonNeg(input.misalignmentDeg)) {
      errors.push({
        code: 'ERR_GEAR_MISALIGN',
        severity: 'critical',
        title: 'Invalid Misalignment Angle',
        detail: 'Misalignment angle A_E must be finite and non-negative.',
      });
    }
    if (
      input.baseFailureRateOverridePerMillionHr !== undefined &&
      !isPos(input.baseFailureRateOverridePerMillionHr)
    ) {
      errors.push({
        code: 'ERR_GEAR_LAMBDA_OVERRIDE',
        severity: 'critical',
        title: 'Invalid Base Failure Rate Override',
        detail: 'Manufacturer base failure rate override must be finite and > 0.',
      });
    }
    if (input.baseFailureRateOverridePerMillionHr === undefined && !isPos(input.designLifeRevolutions)) {
      errors.push({
        code: 'ERR_GEAR_LIFE',
        severity: 'critical',
        title: 'Invalid Design Life Revolutions',
        detail: 'Design life revolutions must be finite and > 0 (default 10^8 rev).',
      });
    }
  } else {
    if (
      !isPos(input.splineLengthIn) ||
      !isPos(input.splineDiameterIn) ||
      !isPos(input.splineTorqueInLbs) ||
      !isPos(input.toothHardnessPsi)
    ) {
      errors.push({
        code: 'ERR_SPLINE_GEOM',
        severity: 'critical',
        title: 'Invalid Spline Geometry / Torque / Hardness',
        detail: 'Spline length G_L, diameter G_D, torque G_T, and hardness G_B must all be finite and > 0.',
      });
    }
    if (!isPos(input.misalignmentDeg)) {
      errors.push({
        code: 'ERR_SPLINE_AE',
        severity: 'critical',
        title: 'Spline Misalignment Angle Must Be > 0',
        detail: 'Canterbury-Lowther Eq. (8-12) has A_E^(-2.36), requiring finite A_E > 0.',
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  const speedRatio = input.operatingSpeedRpm / input.designSpeedRpm;
  if (speedRatio > 1.4 || speedRatio < 0.1) {
    warnings.push({
      code: 'WARN_GEAR_SPEED_RATIO',
      severity: 'warning',
      title: 'Speed Ratio Outside Fig. 8.6 Range (0.1–1.4)',
      detail: `V_o / V_d = ${speedRatio.toFixed(2)} extrapolates beyond Figure 8.6.`,
    });
  }

  const viscRatio = input.specViscosityLbMinIn2 / input.usedViscosityLbMinIn2;
  if (viscRatio < 0.1 || viscRatio > 2.0) {
    warnings.push({
      code: 'WARN_GEAR_VISC_RATIO',
      severity: 'warning',
      title: 'Viscosity Ratio Outside Fig. 8.9 Range (0.1–2.0)',
      detail: `ν_O / ν_L = ${viscRatio.toFixed(2)} extrapolates beyond Figure 8.9.`,
    });
  }

  if (input.operatingTempF < -50 || input.operatingTempF > 700) {
    warnings.push({
      code: 'WARN_GEAR_TEMP_RANGE',
      severity: 'warning',
      title: 'Temperature Outside Fig. 8.10 Range (-50 to 700 °F)',
      detail: `T_AT = ${input.operatingTempF.toFixed(1)} °F extrapolates beyond Figure 8.10.`,
    });
  }

  if (input.modelKind === 'gear') {
    const loadRatio = input.operatingLoadLbs / input.designLoadLbs;
    if (loadRatio > 1.0) {
      warnings.push({
        code: 'WARN_GEAR_OVERLOAD',
        severity: 'critical',
        title: 'CRITICAL: Gear Operating Load Exceeds Design Load (L_O > L_D)',
        detail: `L_O / L_D = ${loadRatio.toFixed(2)} yields C_GP = ${Math.pow(loadRatio / 0.5, 4.69).toFixed(1)}× due to 4.69 power sensitivity!`,
        metric: `L_O / L_D = ${(loadRatio * 100).toFixed(0)}%`,
      });
    } else if (loadRatio > 0.85) {
      warnings.push({
        code: 'WARN_GEAR_HIGH_LOAD',
        severity: 'warning',
        title: 'High Gear Load Ratio (L_O / L_D > 0.85)',
        detail: `C_GP scales as ((L_O / L_D) / 0.5)^4.69; small load increases sharply accelerate tooth fatigue.`,
      });
    } else if (loadRatio < 0.1) {
      warnings.push({
        code: 'WARN_GEAR_LOW_LOAD',
        severity: 'warning',
        title: 'Gear Load Ratio Below Fig. 8.7 Plot (< 0.1)',
        detail: `L_O / L_D = ${loadRatio.toFixed(3)} is below Figure 8.7 plotted domain (0.1–1.2).`,
      });
    }

    if (input.misalignmentDeg > 2.2) {
      warnings.push({
        code: 'WARN_GEAR_MISALIGN_HIGH',
        severity: 'warning',
        title: 'Misalignment Above Fig. 8.8 Plot (> 2.2°)',
        detail: `A_E = ${input.misalignmentDeg}° exceeds Figure 8.8 plotted range (0.4°–2.2°).`,
      });
    } else if (input.misalignmentDeg < 0.4) {
      warnings.push({
        code: 'WARN_GEAR_MISALIGN_LOW',
        severity: input.misalignmentDeg === 0 ? 'warning' : 'info',
        title:
          input.misalignmentDeg === 0
            ? 'Zero Misalignment Yields C_GA = 0 (λ_G = 0)'
            : 'Misalignment Below Fig. 8.8 Plot (< 0.4°)',
        detail:
          input.misalignmentDeg === 0
            ? 'Eq. (8-7) evaluates (0/0.006)^2.36 = 0; practical gearboxes exhibit residual mesh misalignment (Fig. 8.8 begins at 0.4°).'
            : `A_E = ${input.misalignmentDeg}° is below Figure 8.8 plotted range (0.4°–2.2°).`,
      });
    }

    if (input.baseFailureRateOverridePerMillionHr === undefined) {
      warnings.push({
        code: 'INFO_GEAR_UNIT_FIX',
        severity: 'info',
        title: '[VERIFY] Base Rate Unit Conversion Applied (× 10^6)',
        detail:
          'NSWC-11 p. 8-9 footnote writes (RPM × 60)/10^8 (failures/hr); solver multiplies by 10^6 to output consistent failures/10^6 operating hours.',
      });
    }
  } else {
    warnings.push({
      code: 'INFO_SPLINE_UNIT_VERIFY',
      severity: 'info',
      title: '[VERIFY] Spline Eq. (8-11) vs Eq. (8-13) Units',
      detail:
        'NSWC-11 Eq. (8-11) gives λ_GS,B in failures/10^6 revolutions; hourly rate is also shown by multiplying by 60 × RPM.',
    });
  }

  return { valid: true, errors, warnings };
}

export function computeNswc11Gear(input: Nswc11GearInput): Nswc11GearOutput {
  const validation = validateNswc11GearLimits(input);

  if (!validation.valid) {
    return {
      baseFailureRateLambdaB: 0,
      primaryFailureRate: 0,
      primaryUnit: input.modelKind === 'gear' ? 'failures / 10^6 hr' : 'failures / 10^6 rev',
      hourlyFailureRatePerMillionHr: 0,
      impliedMeanHours: 0,
      splineLoadFactorPhi: null,
      splineLifeRevolutionsTheta: null,
      factors: { CGS: 0, CGL: 0, CGT: 0, CGV: input.agmaServiceFactorCGV },
      validation,
      traceSteps: [],
    };
  }

  const CGS = 1.0 + Math.pow(input.operatingSpeedRpm / input.designSpeedRpm, 0.7);
  const CGL = Math.pow(input.specViscosityLbMinIn2 / input.usedViscosityLbMinIn2, 0.54);
  const CGT = computeGearCGT(input.operatingTempF);
  const CGV = input.agmaServiceFactorCGV;

  if (input.modelKind === 'gear') {
    const lambdaGB =
      input.baseFailureRateOverridePerMillionHr !== undefined
        ? input.baseFailureRateOverridePerMillionHr
        : (input.operatingSpeedRpm * 60 * 1_000_000) / input.designLifeRevolutions;

    const loadRatio = input.operatingLoadLbs / input.designLoadLbs;
    const CGP = Math.pow(loadRatio / 0.5, 4.69);
    const aeRad = (input.misalignmentDeg * Math.PI) / 180;
    const CGA = Math.pow(aeRad / 0.006, 2.36);

    const lambdaG = lambdaGB * CGS * CGP * CGA * CGL * CGT * CGV;

    const steps: TraceStep[] = [
      {
        stepNumber: 1,
        label: 'Base Gear Failure Rate (λ_G,B)',
        formulaSymbolic:
          input.baseFailureRateOverridePerMillionHr !== undefined
            ? 'λ_G,B = Manufacturer Spec'
            : 'λ_G,B = (RPM × 60 × 10^6) / Design Life (rev)',
        formulaSubstituted:
          input.baseFailureRateOverridePerMillionHr !== undefined
            ? `λ_G,B = ${fmt(lambdaGB)} failures / 10^6 hr`
            : `λ_G,B = (${input.operatingSpeedRpm} × 60 × 10^6) / ${input.designLifeRevolutions.toExponential(2)}`,
        resultFormatted: fmt(lambdaGB),
        unit: 'failures / 10^6 hr',
        referenceNote: 'NSWC-11 Sec. 8.4 (with 10^6 unit correction per MATH_SPEC.md)',
      },
      {
        stepNumber: 2,
        label: 'Velocity Multiplying Factor (C_GS)',
        formulaSymbolic: 'C_GS = 1.0 + (V_o / V_d)^0.7',
        formulaSubstituted: `C_GS = 1.0 + (${input.operatingSpeedRpm} / ${input.designSpeedRpm})^0.7`,
        resultFormatted: fmt(CGS),
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Eq. (8-3) & Fig. 8.6',
      },
      {
        stepNumber: 3,
        label: 'Gear Loading Multiplying Factor (C_GP)',
        formulaSymbolic: 'C_GP = ((L_O / L_D) / 0.5)^4.69',
        formulaSubstituted: `C_GP = ((${input.operatingLoadLbs} / ${input.designLoadLbs}) / 0.5)^4.69`,
        resultFormatted: fmt(CGP),
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Eq. (8-6) & Fig. 8.7',
      },
      {
        stepNumber: 4,
        label: 'Misalignment Factor (C_GA)',
        formulaSymbolic: 'C_GA = (A_E,rad / 0.006)^2.36 = 12.44 · A_E,deg^2.36',
        formulaSubstituted: `C_GA = (${fmt(aeRad, 5)} / 0.006)^2.36  [A_E = ${fmt(input.misalignmentDeg, 3)}°]`,
        resultFormatted: fmt(CGA),
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Eq. (8-7) & Fig. 8.8',
      },
      {
        stepNumber: 5,
        label: 'Lubricant, Temperature & AGMA Service (C_GL, C_GT, C_GV)',
        formulaSymbolic: 'C_GL = (ν_O / ν_L)^0.54;  C_GT(T_AT);  C_GV(Table 8-1)',
        formulaSubstituted: `C_GL = ${fmt(CGL)};  C_GT(${input.operatingTempF}°F) = ${fmt(CGT)};  C_GV = ${fmt(CGV, 2)}`,
        resultFormatted: fmt(CGL * CGT * CGV),
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Eqs. (8-8), (8-9), (8-10) & Table 8-1',
      },
      {
        stepNumber: 6,
        label: 'Gear Operating Failure Rate (λ_G)',
        formulaSymbolic: 'λ_G = λ_G,B · C_GS · C_GP · C_GA · C_GL · C_GT · C_GV',
        formulaSubstituted: `λ_G = ${fmt(lambdaGB)} × ${fmt(CGS)} × ${fmt(CGP)} × ${fmt(CGA)} × ${fmt(CGL)} × ${fmt(CGT)} × ${fmt(CGV, 2)}`,
        resultFormatted: fmt(lambdaG),
        unit: 'failures / 10^6 hr',
        referenceNote: 'NSWC-11 Ch. 8 Eq. (8-2)',
      },
    ];

    return {
      baseFailureRateLambdaB: lambdaGB,
      primaryFailureRate: lambdaG,
      primaryUnit: 'failures / 10^6 hr',
      hourlyFailureRatePerMillionHr: lambdaG,
      impliedMeanHours: lambdaG > 0 ? 1_000_000 / lambdaG : Infinity,
      splineLoadFactorPhi: null,
      splineLifeRevolutionsTheta: null,
      factors: { CGS, CGP, CGA, CGL, CGT, CGV },
      validation,
      traceSteps: steps,
    };
  }

  // Spline Gear Model (Eqs. 8-11, 8-12, 8-13)
  const aeRad = (input.misalignmentDeg * Math.PI) / 180;
  const phi =
    (4.85e3 * input.toothHardnessPsi * Math.pow(input.splineDiameterIn, 3)) /
    input.splineTorqueInLbs;
  const theta =
    7.08e-10 *
    Math.pow((phi * input.splineLengthIn) / input.splineDiameterIn, 4.56) *
    Math.pow(aeRad, -2.36);
  const lambdaGSB = 1e6 / theta;
  const lambdaGS = lambdaGSB * CGS * CGL * CGT * CGV;
  const hourlyRatePerMillionHr = lambdaGS * (60 * input.operatingSpeedRpm) / 1e6 * 1e6; // wait: lambdaGS is per 1e6 rev, * rev/hr = failures/hr; * 1e6 = failures/10^6 hr -> lambdaGS * 60 * RPM!
  // Let's verify: (lambdaGS failures / 1e6 rev) * (60 * RPM rev / hr) = (lambdaGS * 60 * RPM / 1e6) failures/hr = (lambdaGS * 60 * RPM) failures / 10^6 hr. Wait: let's check!
  // Suppose lambdaGS = 1 failure / 10^6 rev and RPM = 1000. In 1 hour there are 60,000 rev = 0.06 million rev. So failures/hr = 0.06 / 1e0? Wait: 1 * 0.06 = 0.06 failures/hr = 60,000 failures / 10^6 hr.
  // Check formula: lambdaGS * 60 * RPM = 1 * 60 * 1000 = 60,000 failures / 10^6 hr! Exact!

  const steps: TraceStep[] = [
    {
      stepNumber: 1,
      label: 'Spline Load Factor (φ)',
      formulaSymbolic: 'φ = (4.85×10^3 · G_B · G_D^3) / G_T',
      formulaSubstituted: `φ = (4850 × ${fmt(input.toothHardnessPsi, 0)} × ${fmt(input.splineDiameterIn, 3)}^3) / ${fmt(input.splineTorqueInLbs, 1)}`,
      resultFormatted: fmt(phi),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Sec. 8.5 (G_B in lbs/in^2)',
    },
    {
      stepNumber: 2,
      label: 'Canterbury-Lowther Spline Life (θ)',
      formulaSymbolic: 'θ = 7.08×10^-10 · (φ · G_L / G_D)^4.56 · (A_E,rad)^-2.36',
      formulaSubstituted: `θ = 7.08e-10 × (${fmt(phi)} × ${fmt(input.splineLengthIn, 3)} / ${fmt(input.splineDiameterIn, 3)})^4.56 × (${fmt(aeRad, 5)})^-2.36`,
      resultFormatted: theta.toExponential(3),
      unit: 'revolutions',
      referenceNote: 'NSWC-11 Eq. (8-12)',
    },
    {
      stepNumber: 3,
      label: 'Base Spline Failure Rate (λ_GS,B)',
      formulaSymbolic: 'λ_GS,B = 10^6 / θ',
      formulaSubstituted: `λ_GS,B = 1,000,000 / ${theta.toExponential(3)}`,
      resultFormatted: fmt(lambdaGSB),
      unit: 'failures / 10^6 rev',
      referenceNote: 'NSWC-11 Eq. (8-11)',
    },
    {
      stepNumber: 4,
      label: 'Operating Factors (C_GS, C_GL, C_GT, C_GV)',
      formulaSymbolic: 'C_GS · C_GL · C_GT · C_GV',
      formulaSubstituted: `${fmt(CGS)} × ${fmt(CGL)} × ${fmt(CGT)} × ${fmt(CGV, 2)}`,
      resultFormatted: fmt(CGS * CGL * CGT * CGV),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Eqs. (8-3), (8-8), (8-9), (8-10)',
    },
    {
      stepNumber: 5,
      label: 'Spline Failure Rate (λ_GS)',
      formulaSymbolic: 'λ_GS = λ_GS,B · C_GS · C_GL · C_GT · C_GV',
      formulaSubstituted: `λ_GS = ${fmt(lambdaGSB)} × ${fmt(CGS * CGL * CGT * CGV)}`,
      resultFormatted: fmt(lambdaGS),
      unit: 'failures / 10^6 rev',
      referenceNote: 'NSWC-11 Eq. (8-13) (hourly equiv: λ_GS × 60 × RPM failures / 10^6 hr)',
    },
  ];

  return {
    baseFailureRateLambdaB: lambdaGSB,
    primaryFailureRate: lambdaGS,
    primaryUnit: 'failures / 10^6 rev',
    hourlyFailureRatePerMillionHr: hourlyRatePerMillionHr,
    impliedMeanHours: hourlyRatePerMillionHr > 0 ? 1_000_000 / hourlyRatePerMillionHr : Infinity,
    splineLoadFactorPhi: phi,
    splineLifeRevolutionsTheta: theta,
    factors: { CGS, CGL, CGT, CGV },
    validation,
    traceSteps: steps,
  };
}

export const nswc11GearsModel: ModelModule<Nswc11GearInput, Nswc11GearOutput> = {
  version: '1.0.0',
  referenceId: 'gears',
  assumptions: [
    'Gear failure rate model (Eq. 8-2) scales manufacturer base rate (or default 10^8-revolution design life) by speed, load^4.69, misalignment^2.36, viscosity, temperature, and AGMA service factors.',
    'Helical gears are evaluated using an equivalent spur tooth per AGMA strength procedures (Sec. 8.2).',
    'Spline reliability (Eqs. 8-11 to 8-13) embeds torque G_T and misalignment A_E directly inside Canterbury-Lowther life θ, omitting C_GP and C_GA.',
    'Loose splines are assumed flooded with oil where possible and crowned to mitigate fretting wear.',
  ],
  validateLimits: validateNswc11GearLimits,
  calculate: computeNswc11Gear,
  traceSteps: (input) => computeNswc11Gear(input).traceSteps,
};
