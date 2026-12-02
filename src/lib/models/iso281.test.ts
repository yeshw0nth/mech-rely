import { describe, expect, it } from 'vitest';
import {
  buildLoadRpmSafeZone,
  computeAIso,
  computeIso281,
  iso281Model,
  type Iso281Input,
} from './iso281';

const BASE_6206: Iso281Input = {
  designation: 'SKF 6206',
  bearingKind: 'ball',
  dynamicLoadRatingC_kN: 20.3,
  staticLoadRatingC0_kN: 11.2,
  fatigueLoadLimitPu_kN: 0.475,
  limitingSpeedRpm: 15000,
  equivalentLoadP_kN: 3.5,
  rpm: 1450,
  reliabilityPercent: 90,
  lubricationKappa: 1.5,
  contaminationEc: 0.6,
};

describe('iso281Model flagship module', () => {
  it('exposes standardized ModelModule metadata and methods', () => {
    expect(iso281Model.version).toBe('1.0.0');
    expect(iso281Model.referenceId).toBe('bearings-dynamic-rating');
    expect(iso281Model.assumptions.length).toBeGreaterThanOrEqual(4);
    expect(iso281Model.assumptions[0]).toContain('NOT constant-failure-rate MTBF');
    expect(typeof iso281Model.validateLimits).toBe('function');
    expect(typeof iso281Model.calculate).toBe('function');
    expect(typeof iso281Model.traceSteps).toBe('function');
  });

  it('computes exact L10, L10h, and L10m for SKF 6206 ball bearing (p = 3)', () => {
    const out = iso281Model.calculate({ ...BASE_6206, aIsoOverride: 1.5 });
    expect(out.exponentP).toBe(3);
    expect(out.l10MillionRev).toBeCloseTo(195.112, 3);
    expect(out.l10Hours).toBeCloseTo(2242.6667, 2);
    expect(out.a1).toBe(1.0);
    expect(out.aIso).toBe(1.5);
    expect(out.l10mMillionRev).toBeCloseTo(292.668, 3);
    expect(out.l10mHours).toBeCloseTo(3364.0, 2);
    expect(out.traceSteps).toHaveLength(7);
    expect(out.traceSteps[0].formulaSubstituted).toContain('20.3');
    expect(out.traceSteps[0].formulaSubstituted).toContain('3.5');
  });

  it('computes exact L10 for cylindrical roller bearing (p = 10/3)', () => {
    const out = computeIso281({
      designation: 'SKF NU 206 ECP',
      bearingKind: 'roller',
      dynamicLoadRatingC_kN: 44.0,
      staticLoadRatingC0_kN: 36.5,
      fatigueLoadLimitPu_kN: 4.5,
      limitingSpeedRpm: 14000,
      equivalentLoadP_kN: 8.8,
      rpm: 1200,
      reliabilityPercent: 95,
      lubricationKappa: 2.0,
      contaminationEc: 0.8,
      aIsoOverride: 2.0,
    });
    const expectedL10 = Math.pow(44.0 / 8.8, 10 / 3);
    expect(out.exponentP).toBeCloseTo(10 / 3, 6);
    expect(out.l10MillionRev).toBeCloseTo(expectedL10, 4);
    expect(out.a1).toBe(0.64);
    expect(out.l10mMillionRev).toBeCloseTo(0.64 * 2.0 * expectedL10, 4);
  });

  it('computes ISO 281:2007 a_ISO within [0.1, 50] and clamps kappa to [0.1, 4.0]', () => {
    const low = computeAIso('ball', 0.02, 0.1, 0.335, 10);
    expect(low.kappaEffective).toBe(0.1);
    expect(low.aIso).toBeGreaterThanOrEqual(0.1);

    const high = computeAIso('roller', 10, 1.0, 9.8, 1.0);
    expect(high.kappaEffective).toBe(4.0);
    expect(high.aIso).toBeLessThanOrEqual(50);
  });

  it('triggers engineering guardrails for brinelling, speed limit, and axial ratio', () => {
    const approachingC0 = iso281Model.validateLimits({
      ...BASE_6206,
      equivalentLoadP_kN: 9.5, // 84.8% of C0 = 11.2
    });
    expect(approachingC0.valid).toBe(true);
    expect(approachingC0.warnings.some((w) => w.code === 'WARN_BRINELLING_APPROACH')).toBe(true);

    const criticalC0 = iso281Model.validateLimits({
      ...BASE_6206,
      equivalentLoadP_kN: 12.0, // > C0 = 11.2
      rpm: 16500, // > 15000 limiting speed
      radialLoadFR_kN: 8.0,
      axialLoadFA_kN: 3.0, // 37.5% > 30%
    });
    expect(criticalC0.warnings.some((w) => w.code === 'WARN_BRINELLING_CRITICAL')).toBe(true);
    expect(criticalC0.warnings.some((w) => w.code === 'WARN_SPEED_EXCEEDED')).toBe(true);
    expect(criticalC0.warnings.some((w) => w.code === 'WARN_AXIAL_RATIO')).toBe(true);
  });

  it('builds decreasing Safe-Zone load curve as RPM increases', () => {
    const pts = buildLoadRpmSafeZone(BASE_6206, 10000, false, 10);
    expect(pts).toHaveLength(11);
    expect(pts[0].maxLoadForTargetLife_kN).toBeGreaterThanOrEqual(pts[10].maxLoadForTargetLife_kN);
    expect(pts.some((p) => !p.isSpeedValid)).toBe(true);
  });
});
