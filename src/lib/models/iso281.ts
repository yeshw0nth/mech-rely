import type {
  GuardrailMessage,
  ModelModule,
  TraceStep,
  ValidationResult,
} from './types';

export type BearingKind = 'ball' | 'roller';

export type ReliabilityTarget = 90 | 95 | 96 | 97 | 98 | 99;

export interface Iso281Input {
  /** Component label for display/traceability */
  designation?: string;
  /** 'ball' (exponent p = 3) or 'roller' (exponent p = 10/3) */
  bearingKind: BearingKind;
  /** Basic dynamic load rating C (kN) */
  dynamicLoadRatingC_kN: number;
  /** Basic static load rating C0 (kN) */
  staticLoadRatingC0_kN: number;
  /** Fatigue load limit Pu / Cu (kN) */
  fatigueLoadLimitPu_kN: number;
  /** Catalog mechanical limiting speed (RPM) */
  limitingSpeedRpm: number;
  /** Equivalent dynamic bearing load P (kN), or computed from FR/FA if provided */
  equivalentLoadP_kN: number;
  /** Optional radial load component FR (kN) for combined load check */
  radialLoadFR_kN?: number;
  /** Optional axial load component FA (kN) for combined load check */
  axialLoadFA_kN?: number;
  /** Rotational speed n (RPM) */
  rpm: number;
  /** Target reliability % for a1 factor (90% => a1 = 1.00 => L10m) */
  reliabilityPercent: ReliabilityTarget;
  /** Lubrication viscosity ratio kappa = nu / nu1 (typically 0.1 to 4.0) */
  lubricationKappa: number;
  /** Contamination factor eC (0.1 severe to 1.0 extreme cleanliness) */
  contaminationEc: number;
  /** Optional direct override for a_ISO; if omitted, computed via ISO 281:2007 equations */
  aIsoOverride?: number;
}

export interface SafeZonePoint {
  rpm: number;
  maxLoadForTargetLife_kN: number;
  staticSafeLimit_kN: number;
  isSpeedValid: boolean;
}

export interface Iso281Output {
  /** Load-life exponent p (3 for ball, 10/3 for roller) */
  exponentP: number;
  /** Effective equivalent load P used (kN) */
  effectiveLoadP_kN: number;
  /** Static equivalent load P0 used for s0 = C0 / P0 (ISO 76 when FR/FA given, else P) */
  staticEquivalentLoadP0_kN: number;
  /** Basic rating life L10 at 90% survival (millions of revolutions) */
  l10MillionRev: number;
  /** Basic rating life L10h at 90% survival (operating hours) */
  l10Hours: number;
  /** Reliability life modification factor a1 (ISO 281:2007 Table 2) */
  a1: number;
  /** Life modification factor for systems approach a_ISO (capped at 50) */
  aIso: number;
  /** Effective kappa clamped to [0.1, 4.0] per ISO 281:2007 */
  kappaEffective: number;
  /** Modified rating life L10m (or Lnm when R != 90%) in millions of revolutions: a1 * a_ISO * L10 */
  l10mMillionRev: number;
  /** Modified rating life L10mh (or Lnmh) in operating hours */
  l10mHours: number;
  /** Static safety factor s0 = C0 / P */
  staticSafetyFactorS0: number;
  /** Ratio P / C0 (%) */
  staticLoadRatioPercent: number;
  /** Ratio RPM / limitingSpeedRpm (%) */
  speedUtilizationPercent: number;
  /** Intermediate ISO 281 parameter x = eC * Pu / P */
  fatigueRatioX: number;
  /** Validation & engineering guardrails */
  validation: ValidationResult;
  /** Exact substituted glass-box calculation steps */
  traceSteps: TraceStep[];
}

/** ISO 281:2007 Table 2 life adjustment factors for reliability */
export const ISO281_A1_TABLE: Record<ReliabilityTarget, number> = {
  90: 1.0,
  95: 0.64,
  96: 0.55,
  97: 0.47,
  98: 0.37,
  99: 0.25,
};

/** ISO 281:2007 Table 4 guidance presets for contamination factor eC */
export const ISO281_EC_PRESETS = [
  { label: 'Extreme cleanliness (eC = 1.0)', value: 1.0, note: 'Laboratory / particle size <= oil film thickness' },
  { label: 'High cleanliness (eC = 0.8)', value: 0.8, note: 'Oil filtered through fine filter <= 10 um' },
  { label: 'Normal cleanliness (eC = 0.6)', value: 0.6, note: 'Typical industrial gearbox / sealed grease' },
  { label: 'Slight contamination (eC = 0.4)', value: 0.4, note: 'Slight ingress; coarse filtration' },
  { label: 'Severe contamination (eC = 0.1)', value: 0.1, note: 'Heavy particle ingress; worn seals' },
] as const;

export function getExponentP(bearingKind: BearingKind): number {
  return bearingKind === 'ball' ? 3 : 10 / 3;
}

/**
 * Computes ISO 281:2007 Section 7 / Annex A life modification factor a_ISO.
 * Clamps kappa to [0.1, 4.0] and caps a_ISO at 50 per ISO 281:2007.
 */
export function computeAIso(
  bearingKind: BearingKind,
  kappa: number,
  eC: number,
  pu_kN: number,
  p_kN: number
): { aIso: number; kappaEffective: number; fatigueRatioX: number; wasCappedAt50: boolean } {
  const kappaEffective = Math.min(4.0, Math.max(0.1, kappa));
  const fatigueRatioX = p_kN > 0 ? (eC * Math.max(0, pu_kN)) / p_kN : 0;

  if (fatigueRatioX <= 0) {
    return { aIso: 0.1, kappaEffective, fatigueRatioX: 0, wasCappedAt50: false };
  }

  let bracketTerm: number;
  if (bearingKind === 'ball') {
    let inner: number;
    if (kappaEffective < 0.4) {
      inner = 2.5671 - 2.2649 / Math.pow(kappaEffective, 0.054381);
    } else if (kappaEffective < 1.0) {
      inner = 2.5671 - 1.9987 / Math.pow(kappaEffective, 0.19087);
    } else {
      inner = 2.5671 - 1.9987 / Math.pow(kappaEffective, 0.071739);
    }
    const sub = Math.pow(Math.max(0, inner), 0.83) * Math.pow(fatigueRatioX, 1 / 3);
    bracketTerm = 1 - sub;
    if (bracketTerm <= 0) {
      return { aIso: 50, kappaEffective, fatigueRatioX, wasCappedAt50: true };
    }
    const raw = 0.1 * Math.pow(bracketTerm, -9.3);
    if (!Number.isFinite(raw) || raw >= 50) {
      return { aIso: 50, kappaEffective, fatigueRatioX, wasCappedAt50: true };
    }
    return { aIso: raw, kappaEffective, fatigueRatioX, wasCappedAt50: false };
  }

  // Radial roller bearing (ISO 281:2007)
  let inner: number;
  if (kappaEffective < 0.4) {
    inner = 1.5859 - 1.3993 / Math.pow(kappaEffective, 0.054381);
  } else if (kappaEffective < 1.0) {
    inner = 1.5859 - 1.2348 / Math.pow(kappaEffective, 0.19087);
  } else {
    inner = 1.5859 - 1.2348 / Math.pow(kappaEffective, 0.071739);
  }
  const sub = Math.max(0, inner) * Math.pow(fatigueRatioX, 0.4);
  bracketTerm = 1 - sub;
  if (bracketTerm <= 0) {
    return { aIso: 50, kappaEffective, fatigueRatioX, wasCappedAt50: true };
  }
  const raw = 0.1 * Math.pow(bracketTerm, -9.185);
  if (!Number.isFinite(raw) || raw >= 50) {
    return { aIso: 50, kappaEffective, fatigueRatioX, wasCappedAt50: true };
  }
  return { aIso: raw, kappaEffective, fatigueRatioX, wasCappedAt50: false };
}

function isPos(val: number | undefined): val is number {
  return val !== undefined && Number.isFinite(val) && val > 0;
}

function isNonNeg(val: number | undefined): val is number {
  return val !== undefined && Number.isFinite(val) && val >= 0;
}

export function computeStaticEquivalentLoadP0(
  input: Pick<Iso281Input, 'bearingKind' | 'equivalentLoadP_kN' | 'radialLoadFR_kN' | 'axialLoadFA_kN'>
): number {
  if (isNonNeg(input.radialLoadFR_kN) && isNonNeg(input.axialLoadFA_kN)) {
    const x0 = input.bearingKind === 'ball' ? 0.6 : 0.5;
    const y0 = input.bearingKind === 'ball' ? 0.5 : 0.22;
    return Math.max(input.radialLoadFR_kN, x0 * input.radialLoadFR_kN + y0 * input.axialLoadFA_kN);
  }
  return input.equivalentLoadP_kN;
}

function fmt(value: number, decimals = 3): string {
  if (!Number.isFinite(value)) return 'NaN';
  if (Math.abs(value) >= 10000) {
    return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }
  if (Math.abs(value) > 0 && Math.abs(value) < 0.01) {
    return value.toExponential(3);
  }
  return Number(value.toFixed(decimals)).toString();
}

interface Iso281Intermediates {
  exponentP: number;
  pStr: string;
  l10MillionRev: number;
  l10Hours: number;
  a1: number;
  aIso: number;
  kappaEffective: number;
  fatigueRatioX: number;
  wasCappedAt50: boolean;
  l10mMillionRev: number;
  l10mHours: number;
  staticEquivalentLoadP0_kN: number;
  staticSafetyFactorS0: number;
}

function buildTraceStepsFromIntermediates(
  input: Iso281Input,
  calc: Iso281Intermediates
): TraceStep[] {
  const {
    pStr,
    l10MillionRev: l10,
    l10Hours: l10h,
    a1,
    aIso,
    kappaEffective,
    fatigueRatioX,
    wasCappedAt50,
    l10mMillionRev: l10m,
    l10mHours: l10mh,
    staticEquivalentLoadP0_kN: P0,
    staticSafetyFactorS0: s0,
  } = calc;
  const P = input.equivalentLoadP_kN;
  const C = input.dynamicLoadRatingC_kN;
  const C0 = input.staticLoadRatingC0_kN;
  const Pu = input.fatigueLoadLimitPu_kN;
  const n = input.rpm;
  const hasCombinedP0 =
    isNonNeg(input.radialLoadFR_kN) && isNonNeg(input.axialLoadFA_kN);
  const pExp = input.bearingKind === 'ball' ? '3' : '(10/3)';

  const lifeSub = input.reliabilityPercent === 90 ? '10m' : `${100 - input.reliabilityPercent}m`;

  const steps: TraceStep[] = [
    {
      stepNumber: 1,
      label: 'Basic Rating Life (Revolutions)',
      formulaSymbolic: 'L_10 = (C / P)^p',
      formulaSubstituted: `L_10 = (${fmt(C, 2)} / ${fmt(P, 3)})^${pExp}`,
      resultFormatted: fmt(l10, 3),
      unit: 'million rev',
      referenceNote: `ISO 281:2007 Sec. 5/6 (p = ${pStr} for ${input.bearingKind} bearing; NSWC-11 Ch. 7 uses y = 3.0 ball / 3.3 roller)`,
    },
    {
      stepNumber: 2,
      label: 'Basic Rating Life (Operating Hours)',
      formulaSymbolic: 'L_10h = (10^6 / (60 * n)) * L_10',
      formulaSubstituted: `L_10h = (1,000,000 / (60 * ${fmt(n, 0)})) * ${fmt(l10, 3)}`,
      resultFormatted: fmt(l10h, 1),
      unit: 'hours',
      referenceNote: 'ISO 281:2007 / NSWC-11 Eq. (7-2)',
    },
    {
      stepNumber: 3,
      label: 'Reliability Adjustment Factor (a_1)',
      formulaSymbolic: 'a_1 = Table_2(R%)',
      formulaSubstituted: `a_1(${input.reliabilityPercent}% \\mathrm{survival}) = ${fmt(a1, 2)}`,
      resultFormatted: fmt(a1, 2),
      unit: 'dimensionless',
      referenceNote: 'ISO 281:2007 Table 2 (a_1 = 1.00 for L_10m at 90% survival)',
    },
    {
      stepNumber: 4,
      label: 'Life Modification Factor (a_ISO)',
      formulaSymbolic: 'a_ISO = f(kappa, e_C * P_u / P)',
      formulaSubstituted:
        input.aIsoOverride !== undefined
          ? `a_ISO (\\mathrm{manual override}) = ${fmt(aIso, 3)}`
          : `a_ISO(kappa=${fmt(kappaEffective, 2)}, e_C*P_u/P=${fmt(input.contaminationEc, 2)}*${fmt(Pu, 3)}/${fmt(P, 3)}=${fmt(fatigueRatioX, 4)})`,
      resultFormatted: fmt(aIso, 3),
      unit: 'dimensionless',
      referenceNote: wasCappedAt50
        ? 'ISO 281:2007 Sec. 7 (capped at maximum a_ISO = 50)'
        : 'ISO 281:2007 Sec. 7 / Annex A',
    },
    {
      stepNumber: 5,
      label: `Modified Rating Life (L_${lifeSub})`,
      formulaSymbolic: `L_${lifeSub} = a_1 * a_ISO * L_10`,
      formulaSubstituted: `L_${lifeSub} = ${fmt(a1, 2)} * ${fmt(aIso, 3)} * ${fmt(l10, 3)}`,
      resultFormatted: fmt(l10m, 3),
      unit: 'million rev',
      referenceNote: 'ISO 281:2007 Eq. (modified rating life)',
    },
    {
      stepNumber: 6,
      label: `Modified Rating Life Hours (L_${lifeSub}h)`,
      formulaSymbolic: `L_${lifeSub}h = (10^6 / (60 * n)) * L_${lifeSub}`,
      formulaSubstituted: `L_${lifeSub}h = (1,000,000 / (60 * ${fmt(n, 0)})) * ${fmt(l10m, 3)}`,
      resultFormatted: fmt(l10mh, 1),
      unit: 'hours',
      referenceNote: 'ISO 281:2007 modified life in hours at constant speed n',
    },
    {
      stepNumber: 7,
      label: 'Static Load Safety Check (Brinelling Guardrail)',
      formulaSymbolic: hasCombinedP0 ? 's_0 = C_0 / P_0' : 's_0 = C_0 / P',
      formulaSubstituted: `s_0 = ${fmt(C0, 2)} / ${fmt(P0, 3)}`,
      resultFormatted: fmt(s0, 2),
      unit: 'ratio',
      referenceNote: 'ISO 76 / NSWC-11 Sec. 7.5 (P_0 approaching C_0 risks raceway brinelling)',
    },
  ];

  return steps;
}

export function validateIso281Limits(input: Iso281Input): ValidationResult {
  const errors: GuardrailMessage[] = [];
  const warnings: GuardrailMessage[] = [];

  if (!isPos(input.dynamicLoadRatingC_kN)) {
    errors.push({
      code: 'ERR_INVALID_C',
      severity: 'critical',
      title: 'Invalid Dynamic Load Rating (C)',
      detail: 'Basic dynamic load rating C must be finite and greater than 0 kN.',
    });
  }
  if (!isPos(input.staticLoadRatingC0_kN)) {
    errors.push({
      code: 'ERR_INVALID_C0',
      severity: 'critical',
      title: 'Invalid Static Load Rating (C0)',
      detail: 'Basic static load rating C0 must be finite and greater than 0 kN.',
    });
  }
  if (!isPos(input.equivalentLoadP_kN)) {
    errors.push({
      code: 'ERR_INVALID_P',
      severity: 'critical',
      title: 'Invalid Equivalent Load (P)',
      detail: 'Equivalent dynamic load P must be finite and greater than 0 kN.',
    });
  }
  if (!isPos(input.rpm)) {
    errors.push({
      code: 'ERR_INVALID_RPM',
      severity: 'critical',
      title: 'Invalid Rotational Speed (n)',
      detail: 'Operating speed must be finite and greater than 0 RPM for ISO 281 rotating life.',
    });
  }
  if (!isNonNeg(input.limitingSpeedRpm)) {
    errors.push({
      code: 'ERR_INVALID_LIMIT_RPM',
      severity: 'critical',
      title: 'Invalid Limiting Speed',
      detail: 'Catalog limiting speed must be a finite non-negative number.',
    });
  }
  if (!isNonNeg(input.fatigueLoadLimitPu_kN)) {
    errors.push({
      code: 'ERR_INVALID_PU',
      severity: 'critical',
      title: 'Invalid Fatigue Load Limit (Pu)',
      detail: 'Fatigue load limit Pu must be finite and non-negative.',
    });
  }
  if (!isPos(input.lubricationKappa)) {
    errors.push({
      code: 'ERR_INVALID_KAPPA',
      severity: 'critical',
      title: 'Invalid Viscosity Ratio (kappa)',
      detail: 'Lubrication viscosity ratio kappa must be finite and greater than 0.',
    });
  }
  if (!isNonNeg(input.contaminationEc) || input.contaminationEc > 1.0) {
    errors.push({
      code: 'ERR_INVALID_EC',
      severity: 'critical',
      title: 'Invalid Contamination Factor (eC)',
      detail: 'ISO 281 contamination factor eC must lie within [0, 1.0].',
    });
  }
  if (input.aIsoOverride !== undefined && !isPos(input.aIsoOverride)) {
    errors.push({
      code: 'ERR_INVALID_AISO_OVERRIDE',
      severity: 'critical',
      title: 'Invalid Manual a_ISO Override',
      detail: 'Manual a_ISO override must be finite and greater than 0.',
    });
  }
  if (
    (input.radialLoadFR_kN !== undefined && !isNonNeg(input.radialLoadFR_kN)) ||
    (input.axialLoadFA_kN !== undefined && !isNonNeg(input.axialLoadFA_kN))
  ) {
    errors.push({
      code: 'ERR_INVALID_LOAD_COMPONENTS',
      severity: 'critical',
      title: 'Invalid Radial/Axial Load Component',
      detail: 'Radial load F_R and axial load F_A must be finite and non-negative.',
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  // Brinelling / static overload check: P0 (or P) vs C0
  const p0 = computeStaticEquivalentLoadP0(input);
  const governingStaticLoad = Math.max(p0, input.equivalentLoadP_kN);
  const ratioC0 = governingStaticLoad / input.staticLoadRatingC0_kN;
  const s0 = input.staticLoadRatingC0_kN / p0;
  if (ratioC0 >= 1.0) {
    warnings.push({
      code: 'WARN_BRINELLING_CRITICAL',
      severity: 'critical',
      title: 'CRITICAL: Brinelling / Plastic Indentation Risk (P >= C0)',
      detail: `Applied load (${fmt(governingStaticLoad, 2)} kN) meets or exceeds static load rating C0 (${fmt(input.staticLoadRatingC0_kN, 2)} kN). Permanent raceway indentation (brinelling) is expected.`,
      metric: `s0 = ${fmt(s0, 2)} (${fmt(ratioC0 * 100, 1)}% of C0)`,
    });
  } else if (ratioC0 >= 0.8) {
    warnings.push({
      code: 'WARN_BRINELLING_APPROACH',
      severity: 'warning',
      title: 'WARNING: P Approaching C0 — Brinelling Risk',
      detail: `Load is ${fmt(ratioC0 * 100, 1)}% of static rating C0 (s0 = ${fmt(s0, 2)}). Shock loads or transient surges may cause permanent brinelling.`,
      metric: `P0 / C0 = ${fmt(ratioC0 * 100, 1)}%`,
    });
  }

  // Limiting speed check
  if (input.limitingSpeedRpm > 0) {
    const speedRatio = input.rpm / input.limitingSpeedRpm;
    if (speedRatio > 1.0) {
      warnings.push({
        code: 'WARN_SPEED_EXCEEDED',
        severity: 'critical',
        title: 'CRITICAL: Operating Speed Exceeds Catalog Limiting Speed',
        detail: `Speed ${input.rpm.toLocaleString()} RPM exceeds catalog limiting speed (${input.limitingSpeedRpm.toLocaleString()} RPM). Thermal runaway, cage failure, or skidding risk.`,
        metric: `${fmt(speedRatio * 100, 1)}% of limit`,
      });
    } else if (speedRatio >= 0.85) {
      warnings.push({
        code: 'WARN_SPEED_HIGH',
        severity: 'warning',
        title: 'WARNING: Approaching Mechanical Limiting Speed',
        detail: `Speed is at ${fmt(speedRatio * 100, 1)}% of catalog limiting speed (${input.limitingSpeedRpm.toLocaleString()} RPM). Verify lubrication cooling and cage suitability.`,
        metric: `${fmt(speedRatio * 100, 1)}% of limit`,
      });
    }
  }

  // NSWC-11 Ch. 7 p. 7-9 heavy dynamic load note (P > 0.5 C)
  if (input.equivalentLoadP_kN > 0.5 * input.dynamicLoadRatingC_kN) {
    warnings.push({
      code: 'WARN_HEAVY_DYNAMIC_LOAD',
      severity: 'warning',
      title: 'Heavy Dynamic Load (P > 0.5 C)',
      detail: `Equivalent load exceeds 50% of dynamic rating C (${fmt(0.5 * input.dynamicLoadRatingC_kN, 2)} kN). Expect short fatigue life and elevated subsurface spalling risk.`,
      metric: `P / C = ${fmt((input.equivalentLoadP_kN / input.dynamicLoadRatingC_kN) * 100, 1)}%`,
    });
  }

  // NSWC-11 Ch. 7 p. 7-10 axial load limit (FA <= 0.30 FR)
  if (
    input.radialLoadFR_kN !== undefined &&
    input.axialLoadFA_kN !== undefined &&
    input.radialLoadFR_kN > 0 &&
    input.axialLoadFA_kN > 0.3 * input.radialLoadFR_kN
  ) {
    warnings.push({
      code: 'WARN_AXIAL_RATIO',
      severity: 'warning',
      title: 'NSWC-11 Axial Load Limit Exceeded (FA > 0.30 FR)',
      detail: `Axial load FA (${fmt(input.axialLoadFA_kN, 2)} kN) exceeds 30% of radial load FR (${fmt(input.radialLoadFR_kN, 2)} kN). Verify contact angle and thrust capacity.`,
      metric: `FA / FR = ${fmt((input.axialLoadFA_kN / input.radialLoadFR_kN) * 100, 1)}%`,
    });
  }

  // Boundary lubrication check
  if (input.lubricationKappa < 0.1) {
    warnings.push({
      code: 'WARN_KAPPA_LOW',
      severity: 'warning',
      title: 'Boundary Lubrication (kappa < 0.1)',
      detail: 'Viscosity ratio kappa < 0.1 is below the ISO 281:2007 curve domain; kappa is clamped to 0.1 for a_ISO calculation.',
      metric: `kappa = ${fmt(input.lubricationKappa, 2)}`,
    });
  } else if (input.lubricationKappa > 4.0) {
    warnings.push({
      code: 'INFO_KAPPA_CAPPED',
      severity: 'info',
      title: 'Viscosity Ratio Capped at 4.0',
      detail: 'Per ISO 281:2007, kappa > 4.0 is capped at 4.0 when computing a_ISO.',
      metric: `kappa_eff = 4.0`,
    });
  }

  return { valid: true, errors, warnings };
}

/**
 * Generates Load (kN) vs. RPM Safe-Zone curve points for a target L10h or L10mh life in hours.
 * Note: For basic L10h target, P_max(n) = C * (10^6 / (60 * n * L_target))^(1/p).
 */
export function buildLoadRpmSafeZone(
  input: Iso281Input,
  targetLifeHours: number,
  useModifiedAiso = false,
  steps = 20
): SafeZonePoint[] {
  const p = getExponentP(input.bearingKind);
  const a1 = ISO281_A1_TABLE[input.reliabilityPercent] ?? 1.0;
  const calc = computeIso281(input);
  const lifeMultiplier = useModifiedAiso ? Math.max(0.1, a1 * calc.aIso) : 1.0;

  const maxSpeed = Math.max(input.limitingSpeedRpm * 1.15, input.rpm * 1.1, 2000);
  const minSpeed = Math.max(100, Math.round(maxSpeed * 0.05));
  const points: SafeZonePoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const rpm = Math.round(minSpeed + ((maxSpeed - minSpeed) * i) / steps);
    const reqMillionsRev = (60 * rpm * Math.max(1, targetLifeHours)) / (1e6 * lifeMultiplier);
    const pTarget = input.dynamicLoadRatingC_kN / Math.pow(reqMillionsRev, 1 / p);
    const clampedP = Math.min(pTarget, input.staticLoadRatingC0_kN * 1.25);

    points.push({
      rpm,
      maxLoadForTargetLife_kN: Number(clampedP.toFixed(3)),
      staticSafeLimit_kN: Number((input.staticLoadRatingC0_kN * 0.8).toFixed(3)),
      isSpeedValid: input.limitingSpeedRpm > 0 ? rpm <= input.limitingSpeedRpm : true,
    });
  }

  return points;
}

export function computeIso281(input: Iso281Input): Iso281Output {
  const validation = validateIso281Limits(input);
  const exponentP = getExponentP(input.bearingKind);
  const pStr = input.bearingKind === 'ball' ? '3' : '10/3';
  const a1 = ISO281_A1_TABLE[input.reliabilityPercent] ?? 1.0;

  if (!validation.valid) {
    return {
      exponentP,
      effectiveLoadP_kN: Number.isFinite(input.equivalentLoadP_kN) ? input.equivalentLoadP_kN : 0,
      staticEquivalentLoadP0_kN: 0,
      l10MillionRev: 0,
      l10Hours: 0,
      a1,
      aIso: 0,
      kappaEffective: Math.min(4.0, Math.max(0.1, Number.isFinite(input.lubricationKappa) ? input.lubricationKappa : 0.1)),
      l10mMillionRev: 0,
      l10mHours: 0,
      staticSafetyFactorS0: 0,
      staticLoadRatioPercent: 0,
      speedUtilizationPercent: 0,
      fatigueRatioX: 0,
      validation,
      traceSteps: [],
    };
  }

  const l10MillionRev = Math.pow(input.dynamicLoadRatingC_kN / input.equivalentLoadP_kN, exponentP);
  const l10Hours = (1e6 / (60 * input.rpm)) * l10MillionRev;

  const aIsoCalc = computeAIso(
    input.bearingKind,
    input.lubricationKappa,
    input.contaminationEc,
    input.fatigueLoadLimitPu_kN,
    input.equivalentLoadP_kN
  );

  const aIso =
    input.aIsoOverride !== undefined
      ? Math.min(50, input.aIsoOverride)
      : aIsoCalc.aIso;

  const l10mMillionRev = a1 * aIso * l10MillionRev;
  const l10mHours = (1e6 / (60 * input.rpm)) * l10mMillionRev;
  const staticEquivalentLoadP0_kN = computeStaticEquivalentLoadP0(input);
  const staticSafetyFactorS0 = input.staticLoadRatingC0_kN / staticEquivalentLoadP0_kN;
  const staticLoadRatioPercent = (staticEquivalentLoadP0_kN / input.staticLoadRatingC0_kN) * 100;
  const speedUtilizationPercent =
    input.limitingSpeedRpm > 0 ? (input.rpm / input.limitingSpeedRpm) * 100 : 0;

  const traceSteps = buildTraceStepsFromIntermediates(input, {
    exponentP,
    pStr,
    l10MillionRev,
    l10Hours,
    a1,
    aIso,
    kappaEffective: aIsoCalc.kappaEffective,
    fatigueRatioX: aIsoCalc.fatigueRatioX,
    wasCappedAt50: aIsoCalc.wasCappedAt50,
    l10mMillionRev,
    l10mHours,
    staticEquivalentLoadP0_kN,
    staticSafetyFactorS0,
  });

  return {
    exponentP,
    effectiveLoadP_kN: input.equivalentLoadP_kN,
    staticEquivalentLoadP0_kN,
    l10MillionRev,
    l10Hours,
    a1,
    aIso,
    kappaEffective: aIsoCalc.kappaEffective,
    l10mMillionRev,
    l10mHours,
    staticSafetyFactorS0,
    staticLoadRatioPercent,
    speedUtilizationPercent,
    fatigueRatioX: aIsoCalc.fatigueRatioX,
    validation,
    traceSteps,
  };
}

export const iso281Model: ModelModule<Iso281Input, Iso281Output> = {
  version: '1.0.0',
  referenceId: 'bearings-dynamic-rating',
  assumptions: [
    'ISO 281:2007 L_10 rating life is statistical rolling-contact fatigue life at 90% survival probability, NOT constant-failure-rate MTBF and NOT a full Weibull model.',
    'Load-life exponent p = 3 for ball bearings and p = 10/3 for roller bearings (note: NSWC-11 Ch. 7 uses y = 3.0 for ball and y = 3.3 for roller).',
    'Modified rating life L_10m = a_1 * a_ISO * L_10 (where a_1 = 1.00 at 90% reliability; generalized as L_nm when R != 90%).',
    'a_ISO is computed via ISO 281:2007 Sec. 7 / Annex A equations with kappa clamped to [0.1, 4.0] and a_ISO capped at 50.',
    'Assumes properly mounted, aligned bearing operating under steady load P and constant speed n.',
  ],
  validateLimits: validateIso281Limits,
  calculate: computeIso281,
  traceSteps: (input) => computeIso281(input).traceSteps,
};
