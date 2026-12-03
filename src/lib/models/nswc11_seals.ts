import type {
  GuardrailMessage,
  ModelModule,
  TraceStep,
  ValidationResult,
} from './types';

export type SealCategory = 'static-circular' | 'static-gasket' | 'dynamic' | 'mechanical';

export interface SealMaterialPreset {
  name: string;
  ratedTempF: number; // Table 3-5
}

/** NSWC-11 Chapter 3 Table 3-5 TR values for typical seal materials */
export const SEAL_MATERIAL_PRESETS: SealMaterialPreset[] = [
  { name: 'Natural rubber', ratedTempF: 160 },
  { name: 'Leather', ratedTempF: 200 },
  { name: 'Urethane', ratedTempF: 210 },
  { name: 'Nitrile', ratedTempF: 250 },
  { name: 'Neoprene', ratedTempF: 250 },
  { name: 'Ethylene propylene', ratedTempF: 250 },
  { name: 'Butyl rubber', ratedTempF: 250 },
  { name: 'Polyacrylate', ratedTempF: 300 },
  { name: 'Fluorosilicon', ratedTempF: 450 },
  { name: 'Silicon rubbers', ratedTempF: 450 },
  { name: 'Fluorocarbon', ratedTempF: 475 },
  { name: 'Fluroelastomers', ratedTempF: 500 },
  { name: 'Fluroplastics', ratedTempF: 500 },
];

/** NSWC-11 Chapter 3 Table 3-4 particle generation factors (N10) */
export const SEAL_CONTAMINANT_PRESETS = [
  { name: 'Piston Pump (steel)', n10: 0.017 },
  { name: 'Gear Pump (steel)', n10: 0.019 },
  { name: 'Vane Pump (steel)', n10: 0.006 },
  { name: 'Cylinder (steel)', n10: 0.008 },
  { name: 'Sliding action valve (steel)', n10: 0.0004 },
  { name: 'Hose (rubber)', n10: 0.0013 },
] as const;

/** NSWC-11 Chapter 3 Table 3-3 representative C_nu values (2e-8 / dynamic_viscosity) */
export const SEAL_FLUID_PRESETS: Record<string, { tempF: number; cNu: number }[]> = {
  'MIL-H-83282': [
    { tempF: 50, cNu: 0.2137 },
    { tempF: 100, cNu: 0.6643 },
    { tempF: 150, cNu: 1.421 },
    { tempF: 200, cNu: 2.585 },
    { tempF: 250, cNu: 4.063 },
  ],
  'MIL-H-5606': [
    { tempF: 50, cNu: 0.2829 },
    { tempF: 100, cNu: 0.6228 },
    { tempF: 150, cNu: 1.108 },
    { tempF: 200, cNu: 1.783 },
    { tempF: 250, cNu: 2.719 },
  ],
  'SAE 10 Oil': [
    { tempF: 50, cNu: 0.06 },
    { tempF: 100, cNu: 0.25 },
    { tempF: 150, cNu: 0.75 },
    { tempF: 200, cNu: 1.69 },
    { tempF: 250, cNu: 2.65 },
  ],
  'SAE 20 Oil': [
    { tempF: 50, cNu: 0.0314 },
    { tempF: 100, cNu: 0.167 },
    { tempF: 150, cNu: 0.492 },
    { tempF: 200, cNu: 1.183 },
    { tempF: 250, cNu: 2.213 },
  ],
  'SAE 30 Oil': [
    { tempF: 50, cNu: 0.0297 },
    { tempF: 100, cNu: 0.1129 },
    { tempF: 150, cNu: 0.3519 },
    { tempF: 200, cNu: 0.8511 },
    { tempF: 250, cNu: 1.768 },
  ],
  'SAE 40 Oil': [
    { tempF: 50, cNu: 0.0122 },
    { tempF: 100, cNu: 0.0534 },
    { tempF: 150, cNu: 0.2462 },
    { tempF: 200, cNu: 0.6718 },
    { tempF: 250, cNu: 1.325 },
  ],
  'SAE 50 Oil': [
    { tempF: 50, cNu: 0.0037 },
    { tempF: 100, cNu: 0.0326 },
    { tempF: 150, cNu: 0.1251 },
    { tempF: 200, cNu: 0.3986 },
    { tempF: 250, cNu: 0.8509 },
  ],
  'Diesel Fuel': [
    { tempF: 50, cNu: 2.089 },
    { tempF: 100, cNu: 3.847 },
    { tempF: 150, cNu: 6.228 },
    { tempF: 200, cNu: 9.169 },
    { tempF: 250, cNu: 12.78 },
  ],
  Water: [
    { tempF: 50, cNu: 6.309 },
    { tempF: 100, cNu: 12.15 },
    { tempF: 150, cNu: 19.43 },
    { tempF: 200, cNu: 27.3 },
  ],
  Air: [
    { tempF: 50, cNu: 462.9 },
    { tempF: 100, cNu: 430.1 },
    { tempF: 150, cNu: 402.6 },
    { tempF: 200, cNu: 379.4 },
    { tempF: 250, cNu: 359.5 },
  ],
};

export interface Nswc11SealInput {
  designation?: string;
  sealCategory: SealCategory;
  /** Pressure differential P_S = P_1 - P_2 (lbs/in^2) */
  pressureDiffPsi: number;
  /** Allowable leakage Q_f (in^3/min) */
  allowableLeakageIn3Min: number;
  /** Circular seal inner diameter D_SL (in) */
  sealInnerDiameterIn: number;
  /** Flat gasket total linear length L (in) */
  gasketLengthIn: number;
  /** Flat gasket minimum width w (in) */
  gasketWidthIn: number;
  /** Meyer hardness / Young's modulus M (lbs/in^2) */
  meyerHardnessPsi: number;
  /** Contact pressure / stress C (lbs/in^2) */
  contactStressPsi: number;
  /** Surface finish f (microinches RMS) */
  surfaceFinishMicroIn: number;
  /** Dynamic fluid viscosity nu (lbf-min/in^2); or use fluidViscosityFactorOverride */
  fluidViscosityLbMinIn2: number;
  /** Optional direct Table 3-3 C_nu lookup value */
  cNuOverride?: number;
  /** Material max rated temperature T_R (deg F, Table 3-5) */
  ratedTempF: number;
  /** Operating temperature T_O (deg F) */
  operatingTempF: number;
  /** System filter size C_o (microns) */
  filterSizeMicrons: number;
  /** Rated flow rate FR (GPM) */
  flowRateGpm: number;
  /** Contaminant particle factor N_10 (Table 3-4) */
  particleFactorN10: number;
  /** Dynamic / mechanical speed (RPM) */
  rotationalSpeedRpm: number;
  /** Linear sliding surface speed (ft/min); if <=0 derived from pi * d * RPM / 12 */
  surfaceSpeedFpm: number;
  /** Degree of seal unbalance k (0.4 balanced, 1.0 unbalanced) */
  unbalanceFactorK: number;
  /** Design PV value PV_DS (lb/in^2 * ft/min) */
  designPvPsiFpm: number;
  /** Manufacturer PV limit (lb/in^2 * ft/min, Table 3-7) for guardrail check */
  pvLimitPsiFpm?: number;
}

export interface Nswc11SealOutput {
  baseFailureRateLambdaB: number;
  failureRatePerMillionHours: number;
  impliedMeanHours: number;
  isHighSpeedDynamicRegime: boolean;
  operatingPvPsiFpm: number;
  factors: {
    CP: number;
    CQ: number;
    CDL: number;
    CH: number;
    CF: number;
    CV: number;
    CT: number;
    CN: number;
    CPV: number;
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

export function computeOperatingPvPsiFpm(input: Nswc11SealInput): number {
  if (input.rotationalSpeedRpm > 0) {
    return (
      (Math.PI / 12) *
      input.pressureDiffPsi *
      input.sealInnerDiameterIn *
      input.rotationalSpeedRpm *
      input.unbalanceFactorK
    );
  }
  return input.pressureDiffPsi * Math.max(0, input.surfaceSpeedFpm) * input.unbalanceFactorK;
}

export function computeSealCP(pressureDiffPsi: number): number {
  if (pressureDiffPsi <= 1500) return 0.25;
  return Math.pow(pressureDiffPsi / 3000, 2);
}

export function computeSealCQ(allowableLeakageIn3Min: number): number {
  if (allowableLeakageIn3Min > 0.03) return 0.055 / allowableLeakageIn3Min;
  return 4.2 - 79 * allowableLeakageIn3Min;
}

export function computeSealCFStatic(surfaceFinishMicroIn: number): number {
  if (surfaceFinishMicroIn <= 15) return 0.25;
  return Math.pow(surfaceFinishMicroIn, 1.65) / 353;
}

export function computeSealCFDynamic(surfaceFinishMicroIn: number): number {
  if (surfaceFinishMicroIn <= 10) return 1.0;
  return 1 / Math.pow(2, (10 - surfaceFinishMicroIn) / 38);
}

export function computeSealCT(ratedTempF: number, operatingTempF: number): number {
  const diff = ratedTempF - operatingTempF;
  if (diff > 40) return 0.21;
  const t = diff / 18;
  return 1 / Math.pow(2, t);
}

export function validateNswc11SealLimits(input: Nswc11SealInput): ValidationResult {
  const errors: GuardrailMessage[] = [];
  const warnings: GuardrailMessage[] = [];

  if (!isNonNeg(input.pressureDiffPsi)) {
    errors.push({
      code: 'ERR_SEAL_DP',
      severity: 'critical',
      title: 'Invalid Pressure Differential (ΔP)',
      detail: 'Pressure differential P_S = P_1 - P_2 must be finite and non-negative.',
    });
  }
  if (!isNonNeg(input.allowableLeakageIn3Min)) {
    errors.push({
      code: 'ERR_SEAL_QF',
      severity: 'critical',
      title: 'Invalid Allowable Leakage (Q_f)',
      detail: 'Allowable leakage Q_f must be finite and non-negative.',
    });
  }
  if (!isNonNeg(input.surfaceFinishMicroIn)) {
    errors.push({
      code: 'ERR_SEAL_FINISH',
      severity: 'critical',
      title: 'Invalid Surface Finish (f)',
      detail: 'Surface finish f must be finite and non-negative (µin RMS).',
    });
  }
  if (!Number.isFinite(input.operatingTempF) || input.operatingTempF <= -459.67 || !Number.isFinite(input.ratedTempF)) {
    errors.push({
      code: 'ERR_SEAL_TEMP',
      severity: 'critical',
      title: 'Invalid Temperature (T_O or T_R)',
      detail: 'Temperatures T_O and T_R must be finite and above absolute zero (-459.67 °F).',
    });
  }
  if (input.cNuOverride !== undefined) {
    if (!isPos(input.cNuOverride)) {
      errors.push({
        code: 'ERR_SEAL_VISC',
        severity: 'critical',
        title: 'Invalid Table 3-3 Viscosity Factor (C_ν)',
        detail: 'Table 3-3 C_ν override must be finite and > 0.',
      });
    }
  } else if (!isPos(input.fluidViscosityLbMinIn2)) {
    errors.push({
      code: 'ERR_SEAL_VISC',
      severity: 'critical',
      title: 'Invalid Fluid Viscosity (ν)',
      detail: 'Dynamic viscosity ν must be finite and > 0 lbf-min/in² (or supply Table 3-3 C_ν override).',
    });
  }
  if (!isPos(input.filterSizeMicrons) || !isNonNeg(input.flowRateGpm) || !isNonNeg(input.particleFactorN10)) {
    errors.push({
      code: 'ERR_SEAL_CN',
      severity: 'critical',
      title: 'Invalid Contamination Parameters',
      detail: 'Filter size C_o must be > 0 microns and FR, N_10 must be finite and non-negative.',
    });
  }
  if (input.sealCategory === 'static-gasket' && (!isPos(input.gasketWidthIn) || !isPos(input.gasketLengthIn))) {
    errors.push({
      code: 'ERR_GASKET_DIM',
      severity: 'critical',
      title: 'Invalid Gasket Dimensions',
      detail: 'Flat gasket requires finite positive length L and width w.',
    });
  }
  if (
    (input.sealCategory === 'static-circular' ||
      input.sealCategory === 'dynamic' ||
      input.sealCategory === 'mechanical') &&
    !isPos(input.sealInnerDiameterIn)
  ) {
    errors.push({
      code: 'ERR_SEAL_DIAM',
      severity: 'critical',
      title: 'Invalid Seal Diameter',
      detail: 'Seal diameter must be finite and > 0 inches.',
    });
  }

  const isHighSpeedDyn =
    input.sealCategory === 'dynamic' &&
    (input.rotationalSpeedRpm >= 800 || input.surfaceSpeedFpm >= 600);
  const isStaticOrLowSpeedDynamic =
    input.sealCategory === 'static-circular' ||
    input.sealCategory === 'static-gasket' ||
    (input.sealCategory === 'dynamic' && !isHighSpeedDyn);

  if (isStaticOrLowSpeedDynamic && !(isPos(input.contactStressPsi) && isPos(input.meyerHardnessPsi))) {
    errors.push({
      code: 'ERR_SEAL_MC',
      severity: 'critical',
      title: 'Invalid Hardness / Contact Stress',
      detail: 'Meyer hardness M and contact stress C must be finite and > 0 lbs/in².',
    });
  }

  const usesPv = input.sealCategory === 'mechanical' || isHighSpeedDyn;

  if (usesPv) {
    if (!isPos(input.designPvPsiFpm)) {
      errors.push({
        code: 'ERR_SEAL_PVDS',
        severity: 'critical',
        title: 'Invalid Design PV (PV_DS)',
        detail: 'High-speed dynamic / mechanical seals require finite PV_DS > 0 lb/in² · ft/min.',
      });
    }
    if (!isPos(input.unbalanceFactorK) || input.unbalanceFactorK > 1.0) {
      errors.push({
        code: 'ERR_SEAL_UNBALANCE_K',
        severity: 'critical',
        title: 'Invalid Seal Unbalance Factor (k)',
        detail: 'Degree of seal unbalance k must be within (0, 1.0] (0.4 balanced, 1.0 unbalanced).',
      });
    }
    if (
      !isNonNeg(input.rotationalSpeedRpm) ||
      !isNonNeg(input.surfaceSpeedFpm) ||
      (input.rotationalSpeedRpm <= 0 && input.surfaceSpeedFpm <= 0)
    ) {
      errors.push({
        code: 'ERR_SEAL_SPEED',
        severity: 'critical',
        title: 'Invalid Dynamic/Mechanical Speed',
        detail: 'Supply finite rotational RPM > 0 or reciprocating linear speed > 0 ft/min.',
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  // Engineering guardrails from MATH_SPEC.md & NSWC-11 Ch. 3 charts
  if (input.operatingTempF > input.ratedTempF) {
    warnings.push({
      code: 'WARN_SEAL_OVERTEMP',
      severity: 'critical',
      title: 'CRITICAL: Operating Temperature Exceeds Rated Material Limit (T_O > T_R)',
      detail: `T_O (${input.operatingTempF.toFixed(1)}°F) exceeds material rated T_R (${input.ratedTempF}°F). Rapid elastomer hardening/embrittlement and accelerated leakage.`,
      metric: `T_R - T_O = ${(input.ratedTempF - input.operatingTempF).toFixed(1)}°F`,
    });
  } else if (input.ratedTempF - input.operatingTempF < -50) {
    warnings.push({
      code: 'WARN_SEAL_TEMP_DELTA',
      severity: 'warning',
      title: 'Temperature Delta Outside Fig. 3.16 Plot',
      detail: 'T_R - T_O is below -50 °F plotted chart limit.',
    });
  }

  if (!usesPv && input.pressureDiffPsi > 10000) {
    warnings.push({
      code: 'WARN_SEAL_DP_RANGE',
      severity: 'warning',
      title: 'Pressure Exceeds Fig. 3.10 Range (> 10,000 psi)',
      detail: `ΔP = ${input.pressureDiffPsi.toFixed(0)} psi extrapolates beyond Figure 3.10 (10,000 psi max).`,
    });
  }

  if (input.allowableLeakageIn3Min < 0.01 || input.allowableLeakageIn3Min > 0.15) {
    warnings.push({
      code: 'WARN_SEAL_QF_RANGE',
      severity: 'warning',
      title: 'Allowable Leakage Outside Fig. 3.11 Range (0.01–0.15 in³/min)',
      detail: `Q_f = ${input.allowableLeakageIn3Min.toFixed(4)} in³/min extrapolates beyond Figure 3.11.`,
    });
  }

  if (isStaticOrLowSpeedDynamic) {
    const mcRatio = input.meyerHardnessPsi / input.contactStressPsi;
    if (mcRatio < 0.2 || mcRatio > 1.4) {
      warnings.push({
        code: 'WARN_SEAL_MC_RANGE',
        severity: 'warning',
        title: 'Hardness/Stress Ratio Outside Fig. 3.14 Range (0.2–1.4)',
        detail: `M / C = ${mcRatio.toFixed(2)} extrapolates beyond Figure 3.14 (raises C_H rapidly as M/C^4.3).`,
      });
    }
    if (input.sealCategory === 'static-gasket') {
      const lwRatio = input.gasketLengthIn / input.gasketWidthIn;
      if (lwRatio < 2.0 || lwRatio > 24.0) {
        warnings.push({
          code: 'WARN_GASKET_LW_RANGE',
          severity: 'warning',
          title: 'Gasket L/w Ratio Outside Fig. 3.13 Range (2.0–24.0)',
          detail: `L / w = ${lwRatio.toFixed(2)} extrapolates beyond Figure 3.13.`,
        });
      }
    } else if (input.sealInnerDiameterIn < 0.5 || input.sealInnerDiameterIn > 10.0) {
      warnings.push({
        code: 'WARN_SEAL_DSL_RANGE',
        severity: 'warning',
        title: 'Seal Diameter Outside Fig. 3.12 Range (0.5–10.0 in)',
        detail: `D_SL = ${input.sealInnerDiameterIn.toFixed(2)} in extrapolates beyond Figure 3.12.`,
      });
    }
  }

  const isStaticCat = input.sealCategory === 'static-circular' || input.sealCategory === 'static-gasket';
  if (isStaticCat && (input.surfaceFinishMicroIn < 5 || input.surfaceFinishMicroIn > 125)) {
    warnings.push({
      code: 'WARN_SEAL_FINISH_STATIC',
      severity: 'warning',
      title: 'Static Surface Finish Outside Fig. 3.15 Range (5–125 µin)',
      detail: `Finish f = ${input.surfaceFinishMicroIn.toFixed(1)} µin RMS extrapolates beyond Figure 3.15.`,
    });
  } else if (!isStaticCat && input.surfaceFinishMicroIn > 100) {
    warnings.push({
      code: 'WARN_SEAL_FINISH_DYNAMIC',
      severity: 'warning',
      title: 'Dynamic Surface Finish Above Fig. 3.17 Range (> 100 µin)',
      detail: `Finish f = ${input.surfaceFinishMicroIn.toFixed(1)} µin RMS exceeds Figure 3.17 (optimal 10–20 µin).`,
    });
  } else if (!isStaticCat && input.surfaceFinishMicroIn < 8) {
    warnings.push({
      code: 'WARN_SEAL_FINISH_DRAG',
      severity: 'info',
      title: 'Ultra-Smooth Shaft Finish (< 8 µin RMS)',
      detail: 'Sec. 3.3.3.1 notes finishes below 8 µin RMS increase dynamic elastomer frictional drag.',
    });
  }

  if (input.flowRateGpm === 0) {
    warnings.push({
      code: 'WARN_SEAL_ZERO_FLOW_VERIFY',
      severity: 'warning',
      title: '[VERIFY] Zero Flow Rate Yields C_N = 0 (λ_SE = 0)',
      detail:
        'NSWC-11 Table 3-4 defines C_N = (C_o / 10)^3 · FR · N_10; when FR = 0 GPM, the formula collapses to zero without a static-system floor.',
    });
  }

  if (isHighSpeedDyn) {
    warnings.push({
      code: 'WARN_DYNAMIC_ORING_SPEED',
      severity: 'warning',
      title: 'Dynamic Speed >= 800 RPM or 600 ft/min',
      detail:
        'Per NSWC-11 Sec. 3.3, O-rings are not generally used above 800 rpm or 600 ft/min; C_P, C_DL, C_H default to 1.0 and C_PV governs.',
    });
  }

  if (input.sealCategory === 'mechanical') {
    if (input.rotationalSpeedRpm < 800 && input.surfaceSpeedFpm < 600) {
      warnings.push({
        code: 'WARN_MECH_SEAL_LOW_SPEED',
        severity: 'warning',
        title: 'Below Mechanical Seal Speed Regime (< 800 RPM & < 600 ft/min)',
        detail: 'NSWC-11 Sec. 3.4 defines mechanical seals for rotating contact > 800 RPM or sliding > 600 ft/min.',
      });
    }
    if (input.unbalanceFactorK > 0.45) {
      warnings.push({
        code: 'WARN_MECH_SEAL_UNBALANCED',
        severity: 'warning',
        title: 'Unbalanced Mechanical Seal (k > 0.4)',
        detail:
          'NSWC-11 Eq. (3-16) explicitly assumes a balanced mechanical seal (k = 0.4); unbalanced seals experience full stuffing-box closing force.',
      });
    }
  }

  const pvOp = computeOperatingPvPsiFpm(input);
  if (usesPv && input.pvLimitPsiFpm && pvOp > input.pvLimitPsiFpm) {
    warnings.push({
      code: 'WARN_SEAL_PV_EXCEEDED',
      severity: 'critical',
      title: 'CRITICAL: Operating PV Exceeds Face Material PV Limit',
      detail: `Operating PV (${Math.round(pvOp).toLocaleString()}) exceeds Table 3-7 face limit (${input.pvLimitPsiFpm.toLocaleString()} lb/in²·ft/min). Film vaporization and rapid face wear expected.`,
      metric: `${((pvOp / input.pvLimitPsiFpm) * 100).toFixed(0)}% of PV limit`,
    });
  }

  return { valid: true, errors, warnings };
}

export function computeNswc11Seal(input: Nswc11SealInput): Nswc11SealOutput {
  const validation = validateNswc11SealLimits(input);
  const lambdaB =
    input.sealCategory === 'static-circular' || input.sealCategory === 'static-gasket' ? 2.4 : 22.8;

  const isHighSpeedDynamic =
    input.sealCategory === 'dynamic' &&
    (input.rotationalSpeedRpm >= 800 || input.surfaceSpeedFpm >= 600);

  const operatingPv = computeOperatingPvPsiFpm(input);

  if (!validation.valid) {
    return {
      baseFailureRateLambdaB: lambdaB,
      failureRatePerMillionHours: 0,
      impliedMeanHours: 0,
      isHighSpeedDynamicRegime: isHighSpeedDynamic,
      operatingPvPsiFpm: Number.isFinite(operatingPv) ? operatingPv : 0,
      factors: { CP: 1, CQ: 1, CDL: 1, CH: 1, CF: 1, CV: 1, CT: 1, CN: 1, CPV: 1 },
      validation,
      traceSteps: [],
    };
  }

  const CP =
    input.sealCategory === 'mechanical' || isHighSpeedDynamic
      ? 1.0
      : computeSealCP(input.pressureDiffPsi);

  const CQ = computeSealCQ(input.allowableLeakageIn3Min);

  const CDL =
    input.sealCategory === 'mechanical' || isHighSpeedDynamic
      ? 1.0
      : input.sealCategory === 'static-gasket'
      ? 0.45 * (input.gasketLengthIn / input.gasketWidthIn) + 0.32
      : 1.1 * input.sealInnerDiameterIn + 0.32;

  const CH =
    input.sealCategory === 'mechanical' || isHighSpeedDynamic
      ? 1.0
      : Math.pow(input.meyerHardnessPsi / input.contactStressPsi / 0.55, 4.3);

  const CF =
    input.sealCategory === 'static-circular' || input.sealCategory === 'static-gasket'
      ? computeSealCFStatic(input.surfaceFinishMicroIn)
      : computeSealCFDynamic(input.surfaceFinishMicroIn);

  const CV =
    input.cNuOverride !== undefined
      ? input.cNuOverride
      : 2e-8 / input.fluidViscosityLbMinIn2;

  const CT = computeSealCT(input.ratedTempF, input.operatingTempF);

  const CN =
    Math.pow(input.filterSizeMicrons / 10, 3) * input.flowRateGpm * input.particleFactorN10;

  const CPV =
    input.sealCategory === 'mechanical' || isHighSpeedDynamic
      ? operatingPv / input.designPvPsiFpm
      : 1.0;

  const failureRate =
    input.sealCategory === 'mechanical'
      ? lambdaB * CQ * CF * CV * CT * CN * CPV
      : input.sealCategory === 'dynamic'
      ? lambdaB * CP * CQ * CDL * CH * CF * CV * CT * CN * CPV
      : lambdaB * CP * CQ * CDL * CH * CF * CV * CT * CN;

  const steps: TraceStep[] = [
    {
      stepNumber: 1,
      label: 'Allowable Leakage & Surface Finish (C_Q, C_F)',
      formulaSymbolic: 'C_Q(Q_f);  C_F(f)',
      formulaSubstituted: `C_Q(${fmt(input.allowableLeakageIn3Min, 4)}) = ${fmt(CQ)};  C_F(${fmt(input.surfaceFinishMicroIn, 1)} µin) = ${fmt(CF)}`,
      resultFormatted: `${fmt(CQ)} × ${fmt(CF)}`,
      unit: 'dimensionless',
      referenceNote:
        input.sealCategory.startsWith('static')
          ? 'NSWC-11 Fig. 3.11 & Fig. 3.15'
          : 'NSWC-11 Fig. 3.11 & Fig. 3.17',
    },
    {
      stepNumber: 2,
      label: 'Fluid Viscosity & Temperature Factors (C_V, C_T)',
      formulaSymbolic: 'C_ν = ν_o / ν;  C_T = 1 / 2^((T_R - T_O)/18) (or 0.21 if ΔT > 40°F)',
      formulaSubstituted: `C_ν = ${fmt(CV)};  C_T(T_R=${input.ratedTempF}°F, T_O=${input.operatingTempF}°F) = ${fmt(CT)}`,
      resultFormatted: `${fmt(CV)} × ${fmt(CT)}`,
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Table 3-3, Eq. (3-11) & Table 3-5',
    },
    {
      stepNumber: 3,
      label: 'Fluid Contamination Factor (C_N)',
      formulaSymbolic: 'C_N = (C_o / 10)^3 · FR · N_10',
      formulaSubstituted: `C_N = (${fmt(input.filterSizeMicrons, 1)} / 10)^3 × ${fmt(input.flowRateGpm, 2)} × ${fmt(input.particleFactorN10, 4)}`,
      resultFormatted: fmt(CN),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Table 3-4',
    },
    {
      stepNumber: 4,
      label: 'Pressure, Size & Hardness Factors (C_P, C_DL, C_H)',
      formulaSymbolic:
        input.sealCategory === 'mechanical' || isHighSpeedDynamic
          ? 'High-speed/Mechanical: C_P = 1.0, C_DL = 1.0, C_H = 1.0'
          : 'C_P(P_S);  C_DL(size);  C_H = ((M / C) / 0.55)^4.3',
      formulaSubstituted: `C_P = ${fmt(CP)};  C_DL = ${fmt(CDL)};  C_H = ${fmt(CH)}`,
      resultFormatted: fmt(CP * CDL * CH),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Figs. 3.10, 3.12/3.13, 3.14',
    },
    {
      stepNumber: 5,
      label: 'Pressure-Velocity Factor (PV, C_PV)',
      formulaSymbolic: 'PV_OP = (π/12) · DP · d · V · k;  C_PV = PV_OP / PV_DS',
      formulaSubstituted:
        input.sealCategory === 'mechanical' || isHighSpeedDynamic
          ? `PV_OP = ${fmt(operatingPv, 1)};  C_PV = ${fmt(operatingPv, 1)} / ${fmt(input.designPvPsiFpm, 1)} = ${fmt(CPV)}`
          : 'Not active (static or < 800 rpm / < 600 ft/min) => C_PV = 1.000',
      resultFormatted: fmt(CPV),
      unit: 'dimensionless',
      referenceNote: 'NSWC-11 Eqs. (3-13) & (3-15)',
    },
    {
      stepNumber: 6,
      label: 'Seal Failure Rate (λ_SE)',
      formulaSymbolic:
        input.sealCategory === 'mechanical'
          ? 'λ_SE = λ_SE,B · C_Q · C_F · C_V · C_T · C_N · C_PV'
          : input.sealCategory === 'dynamic'
          ? 'λ_SE = λ_SE,B · C_P · C_Q · C_DL · C_H · C_F · C_V · C_T · C_N · C_PV'
          : 'λ_SE = λ_SE,B · C_P · C_Q · C_DL · C_H · C_F · C_V · C_T · C_N',
      formulaSubstituted: `λ_SE = ${lambdaB} × ${fmt(failureRate / lambdaB, 5)}`,
      resultFormatted: fmt(failureRate, 4),
      unit: 'failures / 10^6 hr',
      referenceNote:
        input.sealCategory === 'mechanical'
          ? 'NSWC-11 Eq. (3-16)'
          : input.sealCategory === 'dynamic'
          ? 'NSWC-11 Eq. (3-14)'
          : 'NSWC-11 Eq. (3-7)',
      },
  ];

  return {
    baseFailureRateLambdaB: lambdaB,
    failureRatePerMillionHours: failureRate,
    impliedMeanHours: failureRate > 0 ? 1_000_000 / failureRate : Infinity,
    isHighSpeedDynamicRegime: isHighSpeedDynamic,
    operatingPvPsiFpm: operatingPv,
    factors: { CP, CQ, CDL, CH, CF, CV, CT, CN, CPV },
    validation,
    traceSteps: steps,
  };
}

export const nswc11SealsModel: ModelModule<Nswc11SealInput, Nswc11SealOutput> = {
  version: '1.0.0',
  referenceId: 'seals-static-gaskets',
  assumptions: [
    'Normalized to Navy Maintenance and Material Management (3-M) field failure data (Static λ_SE,B = 2.4; Dynamic/Mechanical λ_SE,B = 22.8 failures/10^6 hr).',
    'Static failure occurs when laminar leakage Q_a reaches allowable leakage threshold Q_f; rubber Meyer hardness M is treated as equivalent to Young’s modulus.',
    'Dynamic seals transition at 800 RPM or 600 ft/min: below threshold, C_P, C_DL, C_H apply and C_PV = 1.0; at/above threshold, C_P = C_DL = C_H = 1.0 and C_PV = PV_OP / PV_DS.',
    'Mechanical seals (Eq. 3-16) explicitly assume a balanced seal design (k = 0.4) operating > 800 RPM or > 600 ft/min.',
  ],
  validateLimits: validateNswc11SealLimits,
  calculate: computeNswc11Seal,
  traceSteps: (input) => computeNswc11Seal(input).traceSteps,
};
