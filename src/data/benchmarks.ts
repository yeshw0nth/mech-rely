import type { Iso281Input } from '../lib/models/iso281';

export interface BenchmarkCase {
  id: string;
  title: string;
  sourceNote: string;
  input: Iso281Input;
  expected: {
    l10MillionRev: number;
    l10Hours: number;
    a1: number;
    s0: number;
    expectedWarningCodes: string[];
  };
}

export const ISO281_BENCHMARKS: BenchmarkCase[] = [
  {
    id: 'bm-6205-nominal',
    title: 'SKF 6205 Deep Groove Ball Bearing — Nominal Industrial Pump',
    sourceNote: 'Hand-verifiable ISO 281:2007 ball bearing baseline (p = 3, R = 90%)',
    input: {
      designation: 'SKF 6205',
      bearingKind: 'ball',
      dynamicLoadRatingC_kN: 14.8,
      staticLoadRatingC0_kN: 7.8,
      fatigueLoadLimitPu_kN: 0.335,
      limitingSpeedRpm: 18000,
      equivalentLoadP_kN: 2.5,
      rpm: 1500,
      reliabilityPercent: 90,
      lubricationKappa: 1.5,
      contaminationEc: 0.6,
    },
    expected: {
      l10MillionRev: Math.pow(14.8 / 2.5, 3), // 207.4747
      l10Hours: (1e6 / (60 * 1500)) * Math.pow(14.8 / 2.5, 3), // 2305.27
      a1: 1.0,
      s0: 7.8 / 2.5, // 3.12
      expectedWarningCodes: [],
    },
  },
  {
    id: 'bm-nu206-roller',
    title: 'SKF NU 206 ECP Cylindrical Roller — High Reliability (95%)',
    sourceNote: 'ISO 281:2007 line-contact roller exponent p = 10/3, Table 2 a1 = 0.64',
    input: {
      designation: 'SKF NU 206 ECP',
      bearingKind: 'roller',
      dynamicLoadRatingC_kN: 44.0,
      staticLoadRatingC0_kN: 36.5,
      fatigueLoadLimitPu_kN: 4.5,
      limitingSpeedRpm: 14000,
      equivalentLoadP_kN: 8.0,
      rpm: 1200,
      reliabilityPercent: 95,
      lubricationKappa: 2.0,
      contaminationEc: 0.8,
    },
    expected: {
      l10MillionRev: Math.pow(44.0 / 8.0, 10 / 3), // 292.3497
      l10Hours: (1e6 / (60 * 1200)) * Math.pow(44.0 / 8.0, 10 / 3), // 4060.41
      a1: 0.64,
      s0: 36.5 / 8.0, // 4.5625
      expectedWarningCodes: [],
    },
  },
  {
    id: 'bm-6308-aerospace-99',
    title: 'SKF 6308 Heavy-Duty Ball Bearing — 99% Survival Target',
    sourceNote: 'ISO 281:2007 Table 2 a1 = 0.25 (99% reliability) at 3,000 RPM',
    input: {
      designation: 'SKF 6308',
      bearingKind: 'ball',
      dynamicLoadRatingC_kN: 42.3,
      staticLoadRatingC0_kN: 24.0,
      fatigueLoadLimitPu_kN: 1.02,
      limitingSpeedRpm: 11000,
      equivalentLoadP_kN: 6.0,
      rpm: 3000,
      reliabilityPercent: 99,
      lubricationKappa: 2.5,
      contaminationEc: 0.8,
    },
    expected: {
      l10MillionRev: Math.pow(42.3 / 6.0, 3), // 350.4026
      l10Hours: (1e6 / (60 * 3000)) * Math.pow(42.3 / 6.0, 3), // 1946.68
      a1: 0.25,
      s0: 24.0 / 6.0, // 4.0
      expectedWarningCodes: [],
    },
  },
  {
    id: 'bm-guardrail-brinelling-overspeed',
    title: 'Guardrail Stress Test — SKF 6204 Brinelling + Overspeed Fault',
    sourceNote: 'Verifies live engineering guardrails when P >= C0 and RPM > limiting speed',
    input: {
      designation: 'SKF 6204',
      bearingKind: 'ball',
      dynamicLoadRatingC_kN: 13.5,
      staticLoadRatingC0_kN: 6.55,
      fatigueLoadLimitPu_kN: 0.28,
      limitingSpeedRpm: 20000,
      equivalentLoadP_kN: 7.0,
      rpm: 21500,
      reliabilityPercent: 90,
      lubricationKappa: 0.5,
      contaminationEc: 0.4,
    },
    expected: {
      l10MillionRev: Math.pow(13.5 / 7.0, 3), // 7.1726
      l10Hours: (1e6 / (60 * 21500)) * Math.pow(13.5 / 7.0, 3), // 5.560
      a1: 1.0,
      s0: 6.55 / 7.0, // 0.9357
      expectedWarningCodes: [
        'WARN_BRINELLING_CRITICAL',
        'WARN_SPEED_EXCEEDED',
        'WARN_HEAVY_DYNAMIC_LOAD',
      ],
    },
  },
];
