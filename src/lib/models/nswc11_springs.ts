import type {
  GuardrailMessage,
  ModelModule,
  TraceStep,
  ValidationResult,
} from './types';

export type SpringType =
  | 'compression'
  | 'extension'
  | 'torsion'
  | 'curved-washer'
  | 'wave-washer'
  | 'belleville-washer'
  | 'cantilever'
  | 'beam';

export interface SpringMaterialPreset {
  name: string;
  modulusRigidityPsi: number | null; // GM (compression/extension)
  modulusElasticityPsi: number; // EM (torsion/washers/flat)
  tensileStrengthPsi: number; // TS (typical at 0.1 in wire, Table 4-3)
}

/** NSWC-11 Chapter 4 Table 4-2 & Table 4-3 material presets */
export const SPRING_MATERIAL_PRESETS: SpringMaterialPreset[] = [
  {
    name: 'Hard Drawn Steel',
    modulusRigidityPsi: 11_500_000,
    modulusElasticityPsi: 28_500_000,
    tensileStrengthPsi: 216_000,
  },
  {
    name: 'Music Wire',
    modulusRigidityPsi: 11_800_000,
    modulusElasticityPsi: 29_000_000,
    tensileStrengthPsi: 295_000,
  },
  {
    name: 'Chrome Silicon / Spring Temper Steel',
    modulusRigidityPsi: 11_200_000,
    modulusElasticityPsi: 29_000_000,
    tensileStrengthPsi: 268_000,
  },
  {
    name: 'Stainless Steel 302',
    modulusRigidityPsi: 10_000_000,
    modulusElasticityPsi: 28_000_000,
    tensileStrengthPsi: 227_000,
  },
  {
    name: 'Stainless 17-7 PH (RH 950)',
    modulusRigidityPsi: 10_500_000,
    modulusElasticityPsi: 29_500_000,
    tensileStrengthPsi: 210_000,
  },
  {
    name: 'Phosphor Bronze',
    modulusRigidityPsi: 6_000_000,
    modulusElasticityPsi: 15_000_000,
    tensileStrengthPsi: 125_000,
  },
  {
    name: 'Beryllium Copper',
    modulusRigidityPsi: 7_000_000,
    modulusElasticityPsi: 17_000_000,
    tensileStrengthPsi: 190_000,
  },
  {
    name: 'Spring Brass',
    modulusRigidityPsi: 5_000_000,
    modulusElasticityPsi: 15_000_000,
    tensileStrengthPsi: 110_000,
  },
  {
    name: 'Inconel 600',
    modulusRigidityPsi: 10_500_000,
    modulusElasticityPsi: 31_000_000,
    tensileStrengthPsi: 158_000,
  },
  {
    name: 'Monel 400',
    modulusRigidityPsi: 9_500_000,
    modulusElasticityPsi: 26_000_000,
    tensileStrengthPsi: 145_000,
  },
];

export const SPRING_BASE_RATES: Record<SpringType, number> = {
  compression: 23.8,
  extension: 23.8,
  torsion: 14.3,
  'curved-washer': 1.1,
  'wave-washer': 1.9,
  'belleville-washer': 2.6,
  cantilever: 1.1,
  beam: 4.4,
};

export const SPRING_REFERENCE_IDS: Record<SpringType, string> = {
  compression: 'springs-compression',
  extension: 'springs-extension',
  torsion: 'springs-torsion',
  'curved-washer': 'springs-curved-washer',
  'wave-washer': 'springs-wave-washer',
  'belleville-washer': 'springs-belleville-washer',
  cantilever: 'springs-cantilever',
  beam: 'springs-beam',
};

export interface Nswc11SpringInput {
  designation?: string;
  springType: SpringType;
  materialName?: string;
  /** Modulus of rigidity GM (lbs/in^2) — compression/extension */
  modulusRigidityPsi: number;
  /** Modulus of elasticity EM (lbs/in^2) — torsion/washers/cantilever/beam */
  modulusElasticityPsi: number;
  /** Material tensile strength TS (lbs/in^2) */
  tensileStrengthPsi: number;
  /** Wire diameter DW (in) — compression/extension/torsion */
  wireDiameterIn: number;
  /** Mean coil diameter DC (in) — compression/extension/torsion */
  meanCoilDiameterIn: number;
  /** Number of active coils Na — compression/extension/torsion */
  activeCoilsNa: number;
  /** Linear deflection (L1 - L2) for compression/extension, or f for washers/cantilever/beam (in) */
  deflectionIn: number;
  /** Angular deflection theta (revolutions) — torsion spring */
  angularDeflectionRev: number;
  /** Material thickness t (in) — washers/cantilever/beam */
  thicknessIn: number;
  /** Outside diameter OD (in) — curved/wave/belleville washers */
  odIn: number;
  /** Inside diameter ID (in) — belleville washer (for R = OD / ID) */
  idIn: number;
  /** Number of waves NW (3..8) — wave washer */
  numberOfWaves: number;
  /** Active spring length L (in) — cantilever/beam */
  lengthIn: number;
  /** Spring cycle rate CR (cycles/min) */
  cycleRateCpm: number;
  /** Corrosive environment factor CR (1.0 if protected, >1.0 per experience) */
  corrosiveFactorCR: number;
  /** Manufacturing process / QC factor CM (1.0 if acceptable QC, >1.0 per experience) */
  manufacturingFactorCM: number;
}

export interface Nswc11SpringOutput {
  baseFailureRateLambdaB: number;
  failureRatePerMillionHours: number;
  impliedMeanHours: number;
  springIndexR: number | null;
  wahlFactorKW: number | null;
  bellevilleRatioR: number | null;
  factors: {
    CG?: number;
    CE?: number;
    CDW?: number;
    CDC?: number;
    CN?: number;
    CY: number;
    CL?: number;
    CK?: number;
    Ct?: number;
    CD?: number;
    Cf?: number;
    CNW?: number;
    CS?: number;
    CCS: number;
    CR: number;
    CM: number;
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

export function computeCycleRateFactorCCS(cycleRateCpm: number): number {
  if (cycleRateCpm <= 30) return 0.1;
  if (cycleRateCpm <= 300) return cycleRateCpm / 300;
  return Math.pow(cycleRateCpm / 300, 3);
}

export function computeWahlFactorKW(r: number): number {
  return (4 * r - 1) / (4 * r - 4) + 0.615 / r;
}

export function computeBellevilleCS(ratioR: number): number {
  const lnR = Math.log(ratioR);
  return (
    Math.pow(6 / (Math.PI * lnR), 3) *
    ((ratioR - 1) / lnR - 1) *
    ((ratioR - 1) / 2) *
    Math.pow((ratioR - 1) / ratioR, 2)
  );
}

export function validateNswc11SpringLimits(input: Nswc11SpringInput): ValidationResult {
  const errors: GuardrailMessage[] = [];
  const warnings: GuardrailMessage[] = [];

  if (!isPos(input.tensileStrengthPsi)) {
    errors.push({
      code: 'ERR_SPRING_TS',
      severity: 'critical',
      title: 'Invalid Tensile Strength (T_S)',
      detail: 'Tensile strength T_S must be finite and greater than 0 lbs/in².',
    });
  }
  if (!isNonNeg(input.cycleRateCpm)) {
    errors.push({
      code: 'ERR_SPRING_CR',
      severity: 'critical',
      title: 'Invalid Cycle Rate (CR)',
      detail: 'Spring cycle rate CR must be finite and non-negative.',
    });
  }
  if (!Number.isFinite(input.corrosiveFactorCR) || input.corrosiveFactorCR < 1.0) {
    errors.push({
      code: 'ERR_SPRING_CORROSION',
      severity: 'critical',
      title: 'Invalid Corrosive Factor (C_R)',
      detail: 'Per NSWC-11 Sec. 4.3.10, C_R must be finite and >= 1.0.',
    });
  }
  if (!Number.isFinite(input.manufacturingFactorCM) || input.manufacturingFactorCM < 1.0) {
    errors.push({
      code: 'ERR_SPRING_MFG',
      severity: 'critical',
      title: 'Invalid Manufacturing Factor (C_M)',
      detail: 'Per NSWC-11 Sec. 4.3.11, C_M must be finite and >= 1.0.',
    });
  }

  const isHelical =
    input.springType === 'compression' ||
    input.springType === 'extension' ||
    input.springType === 'torsion';

  if (isHelical) {
    if (!isPos(input.wireDiameterIn)) {
      errors.push({
        code: 'ERR_SPRING_DW',
        severity: 'critical',
        title: 'Invalid Wire Diameter (D_W)',
        detail: 'Wire diameter D_W must be finite and > 0 inches.',
      });
    }
    if (!isPos(input.meanCoilDiameterIn)) {
      errors.push({
        code: 'ERR_SPRING_DC',
        severity: 'critical',
        title: 'Invalid Mean Coil Diameter (D_C)',
        detail: 'Mean coil diameter D_C must be finite and > 0 inches.',
      });
    }
    if (!isPos(input.activeCoilsNa)) {
      errors.push({
        code: 'ERR_SPRING_NA',
        severity: 'critical',
        title: 'Invalid Active Coils (N_a)',
        detail: 'Number of active coils N_a must be finite and > 0.',
      });
    }
    if (input.springType === 'torsion') {
      if (!isPos(input.modulusElasticityPsi)) {
        errors.push({
          code: 'ERR_SPRING_EM',
          severity: 'critical',
          title: 'Invalid Modulus of Elasticity (E_M)',
          detail: 'Torsion springs require finite E_M > 0 lbs/in².',
        });
      }
      if (!isPos(input.angularDeflectionRev)) {
        errors.push({
          code: 'ERR_SPRING_THETA',
          severity: 'critical',
          title: 'Invalid Angular Deflection (θ)',
          detail: 'Angular deflection θ must be finite and > 0 revolutions.',
        });
      }
    } else {
      if (!isPos(input.modulusRigidityPsi)) {
        errors.push({
          code: 'ERR_SPRING_GM',
          severity: 'critical',
          title: 'Invalid Modulus of Rigidity (G_M)',
          detail: 'Compression/extension springs require finite G_M > 0 lbs/in².',
        });
      }
      if (!isPos(input.deflectionIn)) {
        errors.push({
          code: 'ERR_SPRING_DEFLECTION',
          severity: 'critical',
          title: 'Invalid Spring Deflection',
          detail: 'Deflection (L_1 - L_2) must be finite and > 0 inches.',
        });
      }
      if (isPos(input.wireDiameterIn) && isPos(input.meanCoilDiameterIn)) {
        const r = input.meanCoilDiameterIn / input.wireDiameterIn;
        if (r <= 1.0) {
          errors.push({
            code: 'ERR_SPRING_INDEX_POLE',
            severity: 'critical',
            title: 'Invalid Spring Index (r <= 1)',
            detail: `Spring index r = D_C / D_W = ${r.toFixed(2)} must exceed 1.0 for Wahl factor K_W.`,
          });
        }
      }
    }
  } else {
    if (!isPos(input.modulusElasticityPsi)) {
      errors.push({
        code: 'ERR_SPRING_EM',
        severity: 'critical',
        title: 'Invalid Modulus of Elasticity (E_M)',
        detail: 'Washers, cantilever, and beam springs require finite E_M > 0 lbs/in².',
      });
    }
    if (!isPos(input.thicknessIn)) {
      errors.push({
        code: 'ERR_SPRING_THICKNESS',
        severity: 'critical',
        title: 'Invalid Material Thickness (t)',
        detail: 'Thickness t must be finite and > 0 inches.',
      });
    }
    if (!isPos(input.deflectionIn)) {
      errors.push({
        code: 'ERR_SPRING_DEFLECTION',
        severity: 'critical',
        title: 'Invalid Deflection (f)',
        detail: 'Deflection f must be finite and > 0 inches.',
      });
    }
    if (
      input.springType === 'curved-washer' ||
      input.springType === 'wave-washer' ||
      input.springType === 'belleville-washer'
    ) {
      if (!isPos(input.odIn)) {
        errors.push({
          code: 'ERR_WASHER_OD',
          severity: 'critical',
          title: 'Invalid Washer Outside Diameter (OD)',
          detail: 'Washer outside diameter OD must be finite and > 0 inches.',
        });
      }
      if (input.springType === 'belleville-washer') {
        if (!isPos(input.idIn) || input.odIn <= input.idIn) {
          errors.push({
            code: 'ERR_BELLEVILLE_RATIO',
            severity: 'critical',
            title: 'Invalid Belleville OD/ID Ratio (R <= 1)',
            detail: 'Belleville washer requires OD > ID > 0 so R = OD/ID > 1 (ln(R) in denominator).',
          });
        }
      }
      if (input.springType === 'wave-washer') {
        if (!isPos(input.numberOfWaves)) {
          errors.push({
            code: 'ERR_SPRING_WAVES',
            severity: 'critical',
            title: 'Invalid Wave Count (N_W)',
            detail: 'Wave washer requires N_W > 0 waves (Table 4-4 covers N_W = 3..8).',
          });
        } else if (input.numberOfWaves < 3 || input.numberOfWaves > 8) {
          warnings.push({
            code: 'WARN_WAVE_COUNT_RANGE',
            severity: 'warning',
            title: 'Wave Count Outside Table 4-4 Range (3–8)',
            detail: `NSWC-11 Table 4-4 tabulates N_W = 3..8 waves; entered N_W = ${input.numberOfWaves}.`,
          });
        }
      }
    } else if (!isPos(input.lengthIn)) {
      errors.push({
        code: 'ERR_BEAM_LENGTH',
        severity: 'critical',
        title: 'Invalid Active Spring Length (L)',
        detail: 'Cantilever/beam spring length L must be finite and > 0 inches.',
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  // Non-blocking chart-domain guardrails from MATH_SPEC.md
  if (isHelical) {
    if (input.wireDiameterIn < 0.01 || input.wireDiameterIn > 0.17) {
      warnings.push({
        code: 'WARN_DW_CHART_RANGE',
        severity: 'warning',
        title: 'Wire Diameter Outside Fig. 4.10 Chart Domain (0.01–0.17 in)',
        detail: `D_W = ${input.wireDiameterIn} in extrapolates beyond Figure 4.10. Note Table 4-3 tensile strengths assume 0.1 in wire.`,
      });
    }
    if (input.meanCoilDiameterIn < 0.3 || input.meanCoilDiameterIn > 3.0) {
      warnings.push({
        code: 'WARN_DC_CHART_RANGE',
        severity: 'warning',
        title: 'Coil Diameter Outside Fig. 4.11/4.21 Chart Domain (0.30–3.00 in)',
        detail: `D_C = ${input.meanCoilDiameterIn} in extrapolates beyond NSWC-11 Figure 4.11/4.21.`,
      });
    }
    if (input.activeCoilsNa < 5 || input.activeCoilsNa > 25) {
      warnings.push({
        code: 'WARN_NA_CHART_RANGE',
        severity: 'warning',
        title: 'Active Coils Outside Fig. 4.12 Chart Domain (5–25)',
        detail: `N_a = ${input.activeCoilsNa} extrapolates beyond Figure 4.12.`,
      });
    }
    if (input.springType === 'compression' || input.springType === 'extension') {
      const r = input.meanCoilDiameterIn / input.wireDiameterIn;
      if (r < 4.0 || r > 16.0) {
        warnings.push({
          code: 'WARN_SPRING_INDEX_RANGE',
          severity: 'warning',
          title: 'Spring Index Outside Fig. 4.14 Range (4.0–16.0)',
          detail: `Spring index r = ${r.toFixed(2)} is outside the plotted 4.0–16.0 range (high index tends to tangle/buckle).`,
        });
      }
      if (input.deflectionIn < 0.2 || input.deflectionIn > 6.2) {
        warnings.push({
          code: 'WARN_DEFLECTION_RANGE',
          severity: 'warning',
          title: 'Deflection Outside Fig. 4.13 Chart Domain (0.2–6.2 in)',
          detail: `Deflection ${input.deflectionIn} in extrapolates beyond Figure 4.13.`,
        });
      }
    }
    if (input.springType === 'torsion' && (input.angularDeflectionRev < 0.08 || input.angularDeflectionRev > 1.4)) {
      warnings.push({
        code: 'WARN_TORSION_REV_RANGE',
        severity: 'warning',
        title: 'Angular Rotation Outside Fig. 4.15 Range (0.08–1.40 rev)',
        detail: `θ = ${input.angularDeflectionRev} rev extrapolates beyond Figure 4.15 (Note: p. 4-15 text mis-cites Fig. 4.13).`,
      });
    }
  } else {
    if (input.thicknessIn < 0.01 || input.thicknessIn > 0.08) {
      warnings.push({
        code: 'WARN_THICKNESS_RANGE',
        severity: 'warning',
        title: 'Thickness Outside Fig. 4.16 Range (0.010–0.080 in)',
        detail: `Thickness t = ${input.thicknessIn} in extrapolates beyond Figure 4.16.`,
      });
    }
    if (input.deflectionIn < 0.02 || input.deflectionIn > 0.14) {
      warnings.push({
        code: 'WARN_WASHER_DEFLECTION_RANGE',
        severity: 'warning',
        title: 'Deflection Outside Fig. 4.18 Range (0.02–0.14 in)',
        detail: `Deflection f = ${input.deflectionIn} in extrapolates beyond Figure 4.18.`,
      });
    }
    if (input.springType === 'belleville-washer') {
      const ratioR = input.odIn / input.idIn;
      if (ratioR < 1.2 || ratioR > 5.0) {
        warnings.push({
          code: 'WARN_BELLEVILLE_R_RANGE',
          severity: 'warning',
          title: 'Belleville OD/ID Ratio Outside Fig. 4.19 Range (1.2–5.0)',
          detail: `R = OD/ID = ${ratioR.toFixed(2)} is outside Figure 4.19 plotted range.`,
        });
      }
    }
    if (
      (input.springType === 'curved-washer' ||
        input.springType === 'wave-washer' ||
        input.springType === 'belleville-washer') &&
      (input.odIn < 0.6 || input.odIn > 3.5)
    ) {
      warnings.push({
        code: 'WARN_WASHER_OD_RANGE',
        severity: 'warning',
        title: 'Washer OD Outside Fig. 4.17 Range (0.60–3.50 in)',
        detail: `Washer OD = ${input.odIn} in extrapolates beyond Figure 4.17.`,
      });
    }
    if (
      (input.springType === 'cantilever' || input.springType === 'beam') &&
      (input.lengthIn < 0.6 || input.lengthIn > 3.5)
    ) {
      warnings.push({
        code: 'WARN_BEAM_LENGTH_RANGE',
        severity: 'warning',
        title: 'Active Length Outside Fig. 4.22 Range (0.60–3.50 in)',
        detail: `Spring length L = ${input.lengthIn} in extrapolates beyond Figure 4.22.`,
      });
    }
  }

  if (input.tensileStrengthPsi < 110_000 || input.tensileStrengthPsi > 295_000) {
    warnings.push({
      code: 'WARN_SPRING_TS_RANGE',
      severity: 'warning',
      title: 'Tensile Strength Outside Table 4-3 Range (110–295 kpsi)',
      detail: `T_S = ${(input.tensileStrengthPsi / 1000).toFixed(0)} kpsi extrapolates beyond Table 4-3 spring alloys.`,
    });
  }

  if (input.cycleRateCpm > 500) {
    warnings.push({
      code: 'WARN_CYCLE_RATE_HIGH',
      severity: 'warning',
      title: 'Cycle Rate Above Fig. 4.20 Plot (> 500 cycles/min)',
      detail: `CR = ${input.cycleRateCpm} cpm applies cubic scaling (CR/300)^3; check coil surge / natural frequency resonance.`,
    });
  }

  return { valid: true, errors, warnings };
}

export function computeNswc11Spring(input: Nswc11SpringInput): Nswc11SpringOutput {
  const validation = validateNswc11SpringLimits(input);
  const lambdaB = SPRING_BASE_RATES[input.springType];

  if (!validation.valid) {
    return {
      baseFailureRateLambdaB: lambdaB,
      failureRatePerMillionHours: 0,
      impliedMeanHours: 0,
      springIndexR: null,
      wahlFactorKW: null,
      bellevilleRatioR: null,
      factors: { CY: 0, CCS: 0, CR: input.corrosiveFactorCR, CM: input.manufacturingFactorCM },
      validation,
      traceSteps: [],
    };
  }

  const CY = Math.pow(190_000 / input.tensileStrengthPsi, 3);
  const CCS = computeCycleRateFactorCCS(input.cycleRateCpm);
  const CR = input.corrosiveFactorCR;
  const CM = input.manufacturingFactorCM;

  const steps: TraceStep[] = [];
  let failureRate = 0;
  let springIndexR: number | null = null;
  let wahlFactorKW: number | null = null;
  let bellevilleRatioR: number | null = null;
  const factors: Nswc11SpringOutput['factors'] = { CY, CCS, CR, CM };

  if (input.springType === 'compression' || input.springType === 'extension') {
    const CG = Math.pow(input.modulusRigidityPsi / 11_500_000, 3);
    const CDW = Math.pow(input.wireDiameterIn / 0.085, 3);
    const CDC = Math.pow(0.58 / input.meanCoilDiameterIn, 6);
    const CN = Math.pow(14 / input.activeCoilsNa, 3);
    const CL = Math.pow(input.deflectionIn / 1.07, 3);
    springIndexR = input.meanCoilDiameterIn / input.wireDiameterIn;
    wahlFactorKW = computeWahlFactorKW(springIndexR);
    const CK = Math.pow(wahlFactorKW / 1.219, 3);

    Object.assign(factors, { CG, CDW, CDC, CN, CL, CK });
    failureRate = lambdaB * CG * CDW * CDC * CN * CY * CL * CK * CCS * CR * CM;

    steps.push(
      {
        stepNumber: 1,
        label: 'Modulus of Rigidity Factor (C_G)',
        formulaSymbolic: 'C_G = (G_M / 11.5e6)^3',
        formulaSubstituted: `C_G = (${fmt(input.modulusRigidityPsi, 0)} / 11,500,000)^3`,
        resultFormatted: fmt(CG),
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Ch. 4 Table 4-2',
      },
      {
        stepNumber: 2,
        label: 'Wire & Coil Diameter Factors (C_DW, C_DC)',
        formulaSymbolic: 'C_DW = (D_W / 0.085)^3;  C_DC = (0.58 / D_C)^6',
        formulaSubstituted: `C_DW = (${fmt(input.wireDiameterIn, 4)} / 0.085)^3 = ${fmt(CDW)};  C_DC = (0.58 / ${fmt(input.meanCoilDiameterIn, 4)})^6 = ${fmt(CDC)}`,
        resultFormatted: `${fmt(CDW)} × ${fmt(CDC)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Fig. 4.10 & Fig. 4.11',
      },
      {
        stepNumber: 3,
        label: 'Active Coils & Tensile Strength (C_N, C_Y)',
        formulaSymbolic: 'C_N = (14 / N_a)^3;  C_Y = (190e3 / T_S)^3',
        formulaSubstituted: `C_N = (14 / ${fmt(input.activeCoilsNa, 2)})^3 = ${fmt(CN)};  C_Y = (190,000 / ${fmt(input.tensileStrengthPsi, 0)})^3 = ${fmt(CY)}`,
        resultFormatted: `${fmt(CN)} × ${fmt(CY)}`,
        unit: 'dimensionless',
        referenceNote:
          input.springType === 'extension'
            ? 'NSWC-11 Fig. 4.12 & Table 4-3 (all coils active)'
            : 'NSWC-11 Fig. 4.12 & Table 4-3 (closed ends: N_a = N_total - 2)',
      },
      {
        stepNumber: 4,
        label: 'Deflection & Stress Concentration (C_L, C_K)',
        formulaSymbolic: 'C_L = ((L_1 - L_2) / 1.07)^3;  K_W = (4r-1)/(4r-4) + 0.615/r;  C_K = (K_W / 1.219)^3',
        formulaSubstituted: `C_L = (${fmt(input.deflectionIn, 3)} / 1.07)^3 = ${fmt(CL)};  r = ${fmt(springIndexR, 3)}, K_W = ${fmt(wahlFactorKW, 4)}, C_K = ${fmt(CK)}`,
        resultFormatted: `${fmt(CL)} × ${fmt(CK)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Eq. (4-4), Fig. 4.13 & Fig. 4.14',
      },
      {
        stepNumber: 5,
        label: 'Cycle Rate, Corrosion & QC Factors (C_CS, C_R, C_M)',
        formulaSymbolic: 'C_CS(CR);  C_R;  C_M',
        formulaSubstituted: `C_CS(${fmt(input.cycleRateCpm, 1)} cpm) = ${fmt(CCS)};  C_R = ${fmt(CR, 2)};  C_M = ${fmt(CM, 2)}`,
        resultFormatted: fmt(CCS * CR * CM),
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Fig. 4.20, Sec. 4.3.10 & 4.3.11',
      },
      {
        stepNumber: 6,
        label: 'Helical Spring Failure Rate (λ_SP)',
        formulaSymbolic: 'λ_SP = λ_SP,B · C_G · C_DW · C_DC · C_N · C_Y · C_L · C_K · C_CS · C_R · C_M',
        formulaSubstituted: `λ_SP = ${lambdaB} × ${fmt(CG)} × ${fmt(CDW)} × ${fmt(CDC)} × ${fmt(CN)} × ${fmt(CY)} × ${fmt(CL)} × ${fmt(CK)} × ${fmt(CCS)} × ${fmt(CR, 2)} × ${fmt(CM, 2)}`,
        resultFormatted: fmt(failureRate, 4),
        unit: 'failures / 10^6 hr',
        referenceNote: 'NSWC-11 Ch. 4 Eq. (4-6)',
      }
    );
  } else if (input.springType === 'torsion') {
    const CE = Math.pow(input.modulusElasticityPsi / 28_500_000, 3);
    const CDW = Math.pow(input.wireDiameterIn / 0.085, 3);
    const CN = Math.pow(14 / input.activeCoilsNa, 3);
    const CL = Math.pow(input.angularDeflectionRev / 0.667, 3);
    const CDC = Math.pow(0.58 / input.meanCoilDiameterIn, 3);

    Object.assign(factors, { CE, CDW, CN, CL, CDC });
    failureRate = lambdaB * CE * CDW * CN * CY * CL * CCS * CDC * CR * CM;

    steps.push(
      {
        stepNumber: 1,
        label: 'Elasticity Modulus & Tensile Strength (C_E, C_Y)',
        formulaSymbolic: 'C_E = (E_M / 28.5e6)^3;  C_Y = (190e3 / T_S)^3',
        formulaSubstituted: `C_E = (${fmt(input.modulusElasticityPsi, 0)} / 28,500,000)^3 = ${fmt(CE)};  C_Y = (190,000 / ${fmt(input.tensileStrengthPsi, 0)})^3 = ${fmt(CY)}`,
        resultFormatted: `${fmt(CE)} × ${fmt(CY)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Table 4-2 & Table 4-3',
      },
      {
        stepNumber: 2,
        label: 'Wire, Coil & Active Coils (C_DW, C_DC, C_N)',
        formulaSymbolic: 'C_DW = (D_W / 0.085)^3;  C_DC = (0.58 / D_C)^3;  C_N = (14 / N_a)^3',
        formulaSubstituted: `C_DW = ${fmt(CDW)};  C_DC = (0.58 / ${fmt(input.meanCoilDiameterIn, 4)})^3 = ${fmt(CDC)};  C_N = (14 / ${fmt(input.activeCoilsNa, 1)})^3 = ${fmt(CN)}`,
        resultFormatted: `${fmt(CDW)} × ${fmt(CDC)} × ${fmt(CN)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Fig. 4.10, Fig. 4.21 (exponent 3) & Fig. 4.12',
      },
      {
        stepNumber: 3,
        label: 'Angular Deflection & Cycle Rate (C_L, C_CS)',
        formulaSymbolic: 'C_L = (θ / 0.667)^3;  C_CS(CR)',
        formulaSubstituted: `C_L = (${fmt(input.angularDeflectionRev, 3)} / 0.667)^3 = ${fmt(CL)};  C_CS(${fmt(input.cycleRateCpm, 1)} cpm) = ${fmt(CCS)}`,
        resultFormatted: `${fmt(CL)} × ${fmt(CCS)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Fig. 4.15 & Fig. 4.20',
      },
      {
        stepNumber: 4,
        label: 'Torsion Spring Failure Rate (λ_SP)',
        formulaSymbolic: 'λ_SP = λ_SP,B · C_E · C_DW · C_N · C_Y · C_L · C_CS · C_DC · C_R · C_M',
        formulaSubstituted: `λ_SP = ${lambdaB} × ${fmt(CE)} × ${fmt(CDW)} × ${fmt(CN)} × ${fmt(CY)} × ${fmt(CL)} × ${fmt(CCS)} × ${fmt(CDC)} × ${fmt(CR, 2)} × ${fmt(CM, 2)}`,
        resultFormatted: fmt(failureRate, 4),
        unit: 'failures / 10^6 hr',
        referenceNote: 'NSWC-11 Ch. 4 Eq. (4-12)',
      }
    );
  } else if (
    input.springType === 'curved-washer' ||
    input.springType === 'wave-washer' ||
    input.springType === 'belleville-washer'
  ) {
    const CE = Math.pow(input.modulusElasticityPsi / 28_500_000, 3);
    const Ct = Math.pow(input.thicknessIn / 0.025, 3);
    const CD = Math.pow(1.2 / input.odIn, 6);
    const Cf = Math.pow(input.deflectionIn / 0.055, 3);

    Object.assign(factors, { CE, Ct, CD, Cf });

    if (input.springType === 'curved-washer') {
      failureRate = lambdaB * CE * Ct * CD * CY * Cf * CCS * CR * CM;
    } else if (input.springType === 'wave-washer') {
      const CNW = Math.pow(5 / input.numberOfWaves, 2);
      factors.CNW = CNW;
      failureRate = lambdaB * CE * Ct * CD * CY * Cf * CNW * CCS * CR * CM;
    } else {
      bellevilleRatioR = input.odIn / input.idIn;
      const CS = computeBellevilleCS(bellevilleRatioR);
      factors.CS = CS;
      failureRate = lambdaB * CE * Ct * CD * Cf * CY * CS * CCS * CR * CM;
    }

    steps.push(
      {
        stepNumber: 1,
        label: 'Material Factors (C_E, C_Y)',
        formulaSymbolic: 'C_E = (E_M / 28.5e6)^3;  C_Y = (190e3 / T_S)^3',
        formulaSubstituted: `C_E = ${fmt(CE)};  C_Y = ${fmt(CY)}`,
        resultFormatted: `${fmt(CE)} × ${fmt(CY)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Table 4-2 & Table 4-3',
      },
      {
        stepNumber: 2,
        label: 'Washer Geometry & Deflection (C_t, C_D, C_f)',
        formulaSymbolic: 'C_t = (t / 0.025)^3;  C_D = (1.20 / OD)^6;  C_f = (f / 0.055)^3',
        formulaSubstituted: `C_t = (${fmt(input.thicknessIn, 4)} / 0.025)^3 = ${fmt(Ct)};  C_D = (1.20 / ${fmt(input.odIn, 3)})^6 = ${fmt(CD)};  C_f = (${fmt(input.deflectionIn, 4)} / 0.055)^3 = ${fmt(Cf)}`,
        resultFormatted: `${fmt(Ct)} × ${fmt(CD)} × ${fmt(Cf)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Figs. 4.16, 4.17, 4.18',
      },
      {
        stepNumber: 3,
        label: 'Washer Specialty & Operating Factors',
        formulaSymbolic:
          input.springType === 'wave-washer'
            ? 'C_NW = (5 / NW)^2;  C_CS(CR);  C_R;  C_M'
            : input.springType === 'belleville-washer'
            ? 'C_S(R = OD/ID);  C_CS(CR);  C_R;  C_M'
            : 'C_CS(CR);  C_R;  C_M',
        formulaSubstituted:
          input.springType === 'wave-washer'
            ? `C_NW = (5 / ${input.numberOfWaves})^2 = ${fmt(factors.CNW!)};  C_CS = ${fmt(CCS)};  C_R = ${CR};  C_M = ${CM}`
            : input.springType === 'belleville-washer'
            ? `R = ${fmt(bellevilleRatioR!, 3)}, C_S = ${fmt(factors.CS!)};  C_CS = ${fmt(CCS)};  C_R = ${CR};  C_M = ${CM}`
            : `C_CS = ${fmt(CCS)};  C_R = ${CR};  C_M = ${CM}`,
        resultFormatted: fmt(
          (factors.CNW ?? 1) * (factors.CS ?? 1) * CCS * CR * CM
        ),
        unit: 'dimensionless',
        referenceNote:
          input.springType === 'wave-washer'
            ? 'NSWC-11 Table 4-4 & Fig. 4.20'
            : input.springType === 'belleville-washer'
            ? 'NSWC-11 Fig. 4.19 & Fig. 4.20'
            : 'NSWC-11 Fig. 4.20',
      },
      {
        stepNumber: 4,
        label: 'Spring Washer Failure Rate (λ_SP)',
        formulaSymbolic: 'λ_SP = λ_SP,B · Π C_i',
        formulaSubstituted: `λ_SP = ${lambdaB} × ${fmt(failureRate / lambdaB, 5)}`,
        resultFormatted: fmt(failureRate, 4),
        unit: 'failures / 10^6 hr',
        referenceNote:
          input.springType === 'curved-washer'
            ? 'NSWC-11 Eq. (4-14)'
            : input.springType === 'wave-washer'
            ? 'NSWC-11 Eq. (4-16)'
            : 'NSWC-11 Eq. (4-18)',
      }
    );
  } else {
    // Cantilever or Beam Spring
    const CE = Math.pow(input.modulusElasticityPsi / 28_500_000, 3);
    const Ct = Math.pow(input.thicknessIn / 0.025, 3);
    const CL = Math.pow(1.2 / input.lengthIn, 6);
    const Cf = Math.pow(input.deflectionIn / 0.055, 3);

    Object.assign(factors, { CE, Ct, CL, Cf });
    failureRate = lambdaB * CE * Ct * CL * Cf * CY * CCS * CR * CM;

    steps.push(
      {
        stepNumber: 1,
        label: 'Material Factors (C_E, C_Y)',
        formulaSymbolic: 'C_E = (E_M / 28.5e6)^3;  C_Y = (190e3 / T_S)^3',
        formulaSubstituted: `C_E = ${fmt(CE)};  C_Y = ${fmt(CY)}`,
        resultFormatted: `${fmt(CE)} × ${fmt(CY)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Table 4-2 & Table 4-3',
      },
      {
        stepNumber: 2,
        label: 'Strip Geometry & Deflection (C_t, C_L, C_f)',
        formulaSymbolic: 'C_t = (t / 0.025)^3;  C_L = (1.20 / L)^6;  C_f = (f / 0.055)^3',
        formulaSubstituted: `C_t = ${fmt(Ct)};  C_L = (1.20 / ${fmt(input.lengthIn, 3)})^6 = ${fmt(CL)};  C_f = ${fmt(Cf)}`,
        resultFormatted: `${fmt(Ct)} × ${fmt(CL)} × ${fmt(Cf)}`,
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Figs. 4.16, 4.22, 4.18',
      },
      {
        stepNumber: 3,
        label: 'Cycle Rate, Corrosion & QC (C_CS, C_R, C_M)',
        formulaSymbolic: 'C_CS(CR);  C_R;  C_M',
        formulaSubstituted: `C_CS = ${fmt(CCS)};  C_R = ${CR};  C_M = ${CM}`,
        resultFormatted: fmt(CCS * CR * CM),
        unit: 'dimensionless',
        referenceNote: 'NSWC-11 Fig. 4.20, Sec. 4.3.10 & 4.3.11',
      },
      {
        stepNumber: 4,
        label: `${input.springType === 'cantilever' ? 'Cantilever' : 'Beam'} Spring Failure Rate (λ_SP)`,
        formulaSymbolic: 'λ_SP = λ_SP,B · C_E · C_t · C_L · C_f · C_Y · C_CS · C_R · C_M',
        formulaSubstituted: `λ_SP = ${lambdaB} × ${fmt(CE)} × ${fmt(Ct)} × ${fmt(CL)} × ${fmt(Cf)} × ${fmt(CY)} × ${fmt(CCS)} × ${CR} × ${CM}`,
        resultFormatted: fmt(failureRate, 4),
        unit: 'failures / 10^6 hr',
        referenceNote:
          input.springType === 'cantilever' ? 'NSWC-11 Eq. (4-20)' : 'NSWC-11 Eq. (4-22)',
      }
    );
  }

  return {
    baseFailureRateLambdaB: lambdaB,
    failureRatePerMillionHours: failureRate,
    impliedMeanHours: failureRate > 0 ? 1_000_000 / failureRate : Infinity,
    springIndexR,
    wahlFactorKW,
    bellevilleRatioR,
    factors,
    validation,
    traceSteps: steps,
  };
}

export const nswc11SpringsModel: ModelModule<Nswc11SpringInput, Nswc11SpringOutput> = {
  version: '1.0.0',
  referenceId: 'springs-compression',
  assumptions: [
    'NSWC-11 Ch. 4 empirical spring models scale base failure rates using cubic stress-to-tensile-strength power laws ((S / T_S)^3) calibrated against field data.',
    'Intended for use in the absence of manufacturer S_10 (90% survival fatigue cycle) test data.',
    'Compression springs with closed ends assume N_a = N_total - 2 active coils; extension springs use all coils active (N_a = N_total).',
    'Shaped springs (conical, barrel, hourglass) are analyzed by subdividing into increments and summing failure rates (Sec. 4.3.7).',
  ],
  validateLimits: validateNswc11SpringLimits,
  calculate: computeNswc11Spring,
  traceSteps: (input) => computeNswc11Spring(input).traceSteps,
};
