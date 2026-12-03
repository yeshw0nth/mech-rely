import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { traceStringToLatex } from '../../../components/ui/MathFormula';
import { ISO281_BENCHMARKS } from '../../../data/benchmarks';
import referencesData from '../../../data/references.json';
import {
  cToF,
  fToC,
  gpmToLpm,
  hpToKw,
  in3MinToMlMin,
  inLbfToNm,
  inToMm,
  kwToHp,
  lbfToN,
  lpmToGpm,
  microInToMicroM,
  microMToMicroIn,
  mlMinToIn3Min,
  mmToIn,
  mpaToPsi,
  nToLbf,
  nmToInLbf,
  pitchMmToTpi,
  psiToMpa,
  tpiToPitchMm,
  viscImpToPaS,
  viscPaSToImp,
} from '../../units';
import { iso281Model, type Iso281Input } from '../iso281';
import { nswc11FastenersModel, type Nswc11FastenerInput } from '../nswc11_fasteners';
import { nswc11GearsModel, type Nswc11GearInput } from '../nswc11_gears';
import { nswc11SealsModel, type Nswc11SealInput } from '../nswc11_seals';
import { nswc11ShaftsModel, type Nswc11ShaftInput } from '../nswc11_shafts';
import { nswc11SpringsModel, type Nswc11SpringInput } from '../nswc11_springs';

function pctError(actual: number, expected: number): number {
  if (expected === 0) return actual === 0 ? 0 : 100;
  return (Math.abs(actual - expected) / Math.abs(expected)) * 100;
}

describe('Phase 4 Engineering Math Verification (< 0.01% error)', () => {
  it('verifies all ISO281_BENCHMARKS cases within 0.01%', () => {
    for (const bm of ISO281_BENCHMARKS) {
      const out = iso281Model.calculate(bm.input);
      expect(pctError(out.l10MillionRev, bm.expected.l10MillionRev)).toBeLessThan(0.01);
      expect(pctError(out.staticSafetyFactorS0, bm.expected.s0)).toBeLessThan(0.01);
      for (const code of bm.expected.expectedWarningCodes) {
        expect(out.validation.warnings.some((w) => w.code === code)).toBe(true);
      }
    }
  });

  // ── 1. Bearings (ISO 281:2007) ────────────────────────────────────────────
  it('Bearing Case B-1: SKF 6205-2RSH ball bearing L10, L10h, Lnmh, and s0', () => {
    const input: Iso281Input = {
      designation: 'SKF 6205-2RSH',
      bearingKind: 'ball',
      dynamicLoadRatingC_kN: 14.8,
      staticLoadRatingC0_kN: 7.8,
      fatigueLoadLimitPu_kN: 0.335,
      limitingSpeedRpm: 8500,
      equivalentLoadP_kN: 2.5,
      rpm: 1500,
      reliabilityPercent: 90,
      lubricationKappa: 1.5,
      contaminationEc: 0.5,
    };
    const out = iso281Model.calculate(input);

    const expL10 = Math.pow(14.8 / 2.5, 3);
    const expL10h = (expL10 * 1e6) / (60 * 1500);
    const expS0 = 7.8 / 2.5;

    expect(pctError(out.l10MillionRev, expL10)).toBeLessThan(0.01);
    expect(pctError(out.l10Hours, expL10h)).toBeLessThan(0.01);
    expect(pctError(out.staticSafetyFactorS0, expS0)).toBeLessThan(0.01);
    expect(out.a1).toBe(1.0);
    expect(out.validation.valid).toBe(true);
  });

  it('Bearing Case B-2: Roller bearing NU 206 ECP p=10/3, R=95%, and combined FR/FA static P0', () => {
    const input: Iso281Input = {
      designation: 'SKF NU 206 ECP',
      bearingKind: 'roller',
      dynamicLoadRatingC_kN: 44.0,
      staticLoadRatingC0_kN: 36.5,
      fatigueLoadLimitPu_kN: 4.55,
      limitingSpeedRpm: 12000,
      equivalentLoadP_kN: 11.0,
      radialLoadFR_kN: 9.0,
      axialLoadFA_kN: 3.0,
      rpm: 1000,
      reliabilityPercent: 95,
      lubricationKappa: 1.2,
      contaminationEc: 0.6,
      aIsoOverride: 1.25,
    };
    const out = iso281Model.calculate(input);

    const expL10 = Math.pow(44.0 / 11.0, 10 / 3);
    const expL10h = (expL10 * 1e6) / (60 * 1000);
    const expLnmh = 0.64 * 1.25 * expL10h;
    // ISO 76 radial roller static: max(FR, 0.5*FR + 0.22*FA) = max(9.0, 4.5 + 0.66) = 9.0 kN
    const expP0 = Math.max(9.0, 0.5 * 9.0 + 0.22 * 3.0);

    expect(pctError(out.l10MillionRev, expL10)).toBeLessThan(0.01);
    expect(pctError(out.l10Hours, expL10h)).toBeLessThan(0.01);
    expect(pctError(out.l10mHours, expLnmh)).toBeLessThan(0.01);
    expect(pctError(out.staticEquivalentLoadP0_kN, expP0)).toBeLessThan(0.01);
  });

  // ── 2. Springs (NSWC-11 Ch. 4) ────────────────────────────────────────────
  it('Spring Case SP-1: Compression spring closed-form NSWC-11 Sec. 4.4', () => {
    const input: Nswc11SpringInput = {
      designation: 'Precision Compression SP-1',
      springType: 'compression',
      materialName: 'Music Wire',
      modulusRigidityPsi: 11_800_000,
      modulusElasticityPsi: 29_000_000,
      tensileStrengthPsi: 295_000,
      wireDiameterIn: 0.08,
      meanCoilDiameterIn: 0.6,
      activeCoilsNa: 8,
      deflectionIn: 0.45,
      angularDeflectionRev: 0.25,
      thicknessIn: 0.04,
      odIn: 1.0,
      idIn: 0.5,
      numberOfWaves: 4,
      lengthIn: 1.5,
      cycleRateCpm: 120,
      corrosiveFactorCR: 1.0,
      manufacturingFactorCM: 1.0,
    };
    const out = nswc11SpringsModel.calculate(input);

    const r = 0.6 / 0.08;
    const kw = (4 * r - 1) / (4 * r - 4) + 0.615 / r;
    const expected =
      23.8 *
      Math.pow(11_800_000 / 11_500_000, 3) *
      Math.pow(0.08 / 0.085, 3) *
      Math.pow(0.58 / 0.6, 6) *
      Math.pow(14 / 8, 3) *
      Math.pow(190_000 / 295_000, 3) *
      Math.pow(0.45 / 1.07, 3) *
      Math.pow(kw / 1.219, 3) *
      (120 / 300);

    expect(pctError(out.failureRatePerMillionHours, expected)).toBeLessThan(0.01);
  });

  it('Spring Case SP-2: Belleville washer Sec. 4.8 Eq. (4-15) and high CR >= 300 cpm', () => {
    const input: Nswc11SpringInput = {
      designation: 'Belleville Disk SP-2',
      springType: 'belleville-washer',
      materialName: 'Hard Drawn Steel',
      modulusRigidityPsi: 11_500_000,
      modulusElasticityPsi: 30_000_000,
      tensileStrengthPsi: 220_000,
      wireDiameterIn: 0.08,
      meanCoilDiameterIn: 0.6,
      activeCoilsNa: 8,
      deflectionIn: 0.03,
      angularDeflectionRev: 0.25,
      thicknessIn: 0.06,
      odIn: 1.5,
      idIn: 0.75,
      numberOfWaves: 4,
      lengthIn: 1.5,
      cycleRateCpm: 600,
      corrosiveFactorCR: 1.1,
      manufacturingFactorCM: 1.0,
    };
    const out = nswc11SpringsModel.calculate(input);

    const R = 1.5 / 0.75;
    const lnR = Math.log(R);
    const cs =
      Math.pow(6 / (Math.PI * lnR), 3) *
      ((R - 1) / lnR - 1) *
      ((R - 1) / 2) *
      Math.pow((R - 1) / R, 2);
    const expected =
      2.6 *
      Math.pow(30_000_000 / 28_500_000, 3) *
      Math.pow(0.06 / 0.025, 3) *
      Math.pow(1.2 / 1.5, 6) *
      Math.pow(190_000 / 220_000, 3) *
      Math.pow(0.03 / 0.055, 3) *
      cs *
      Math.pow(600 / 300, 3) *
      1.1 *
      1.0;

    expect(pctError(out.failureRatePerMillionHours, expected)).toBeLessThan(0.01);
  });

  // ── 3. Seals & Gaskets (NSWC-11 Ch. 3) ────────────────────────────────────
  it('Seal Case SE-1: Static circular O-ring closed-form NSWC-11 Eq. 3-1', () => {
    const input: Nswc11SealInput = {
      designation: 'Static NBR O-Ring SE-1',
      sealCategory: 'static-circular',
      pressureDiffPsi: 1500,
      allowableLeakageIn3Min: 0.04,
      sealInnerDiameterIn: 2.2,
      gasketLengthIn: 4.0,
      gasketWidthIn: 0.5,
      meyerHardnessPsi: 3000,
      contactStressPsi: 3000,
      surfaceFinishMicroIn: 16,
      fluidViscosityLbMinIn2: 2e-8,
      cNuOverride: 1.421,
      ratedTempF: 250,
      operatingTempF: 180,
      filterSizeMicrons: 10,
      flowRateGpm: 5,
      particleFactorN10: 0.008,
      rotationalSpeedRpm: 0,
      surfaceSpeedFpm: 0,
      unbalanceFactorK: 0.4,
      designPvPsiFpm: 150000,
    };
    const out = nswc11SealsModel.calculate(input);

    const cp = 0.25; // P_S <= 1500 psi
    const cq = 0.055 / 0.04;
    const cdl = 1.1 * 2.2 + 0.32;
    const ch = Math.pow((3000 / 3000) / 0.55, 4.3);
    const cf = Math.pow(16, 1.65) / 353;
    const cv = 1.421;
    const ct = 0.21; // T_R - T_O = 70 > 40 degF
    const cn = Math.pow(10 / 10, 3) * 5 * 0.008;
    const expected = 2.4 * cp * cq * cdl * ch * cf * cv * ct * cn;

    expect(pctError(out.failureRatePerMillionHours, expected)).toBeLessThan(0.01);
    expect(out.isHighSpeedDynamicRegime).toBe(false);
  });

  it('Seal Case SE-2: Reciprocating linear dynamic seal (RPM = 0, surfaceSpeedFpm = 200)', () => {
    const input: Nswc11SealInput = {
      designation: 'Reciprocating Rod Seal SE-2',
      sealCategory: 'dynamic',
      pressureDiffPsi: 2000,
      allowableLeakageIn3Min: 0.05,
      sealInnerDiameterIn: 1.5,
      gasketLengthIn: 4.0,
      gasketWidthIn: 0.5,
      meyerHardnessPsi: 3000,
      contactStressPsi: 3000,
      surfaceFinishMicroIn: 12,
      fluidViscosityLbMinIn2: 1.5e-8,
      ratedTempF: 250,
      operatingTempF: 200,
      filterSizeMicrons: 5,
      flowRateGpm: 4,
      particleFactorN10: 0.008,
      rotationalSpeedRpm: 0,
      surfaceSpeedFpm: 200,
      unbalanceFactorK: 0.5,
      designPvPsiFpm: 150000,
    };
    const out = nswc11SealsModel.calculate(input);
    const expPv = 2000 * 200 * 0.5;
    expect(pctError(out.operatingPvPsiFpm, expPv)).toBeLessThan(0.01);
    expect(out.isHighSpeedDynamicRegime).toBe(false);
    expect(out.factors.CPV).toBe(1.0);
  });

  it('Seal Case SE-3: Mechanical face seal PV duty Eq. (3-16) at 3600 RPM', () => {
    const input: Nswc11SealInput = {
      designation: 'Mechanical Pump Seal SE-3',
      sealCategory: 'mechanical',
      pressureDiffPsi: 400,
      allowableLeakageIn3Min: 0.06,
      sealInnerDiameterIn: 2.0,
      gasketLengthIn: 4.0,
      gasketWidthIn: 0.5,
      meyerHardnessPsi: 60000,
      contactStressPsi: 50000,
      surfaceFinishMicroIn: 10,
      fluidViscosityLbMinIn2: 2e-8,
      ratedTempF: 350,
      operatingTempF: 200,
      filterSizeMicrons: 10,
      flowRateGpm: 8,
      particleFactorN10: 0.017,
      rotationalSpeedRpm: 3600,
      surfaceSpeedFpm: 0,
      unbalanceFactorK: 0.45,
      designPvPsiFpm: 200000,
    };
    const out = nswc11SealsModel.calculate(input);
    const expPv = (Math.PI / 12) * 400 * 2.0 * 3600 * 0.45;
    const expCpv = expPv / 200000;
    const expRate =
      22.8 *
      (0.055 / 0.06) *
      1.0 *
      (2e-8 / 2e-8) *
      0.21 *
      (Math.pow(10 / 10, 3) * 8 * 0.017) *
      expCpv;
    expect(pctError(out.operatingPvPsiFpm, expPv)).toBeLessThan(0.01);
    expect(pctError(out.factors.CPV, expCpv)).toBeLessThan(0.01);
    expect(pctError(out.failureRatePerMillionHours, expRate)).toBeLessThan(0.01);
  });

  // ── 4. Gears & Splines (NSWC-11 Ch. 8) ────────────────────────────────────
  it('Gear Case GR-1: Spur gear set closed-form NSWC-11 Eq. 8-2..8-10', () => {
    const input: Nswc11GearInput = {
      designation: 'Spur Gear Set GR-1',
      modelKind: 'gear',
      operatingSpeedRpm: 1500,
      designSpeedRpm: 1800,
      operatingLoadLbs: 900,
      designLoadLbs: 1200,
      misalignmentDeg: 0.5,
      specViscosityLbMinIn2: 2.4e-8,
      usedViscosityLbMinIn2: 1.8e-8,
      operatingTempF: 180,
      agmaServiceFactorCGV: 1.25,
      designLifeRevolutions: 1e8,
      splineLengthIn: 2,
      splineDiameterIn: 1.5,
      splineTorqueInLbs: 5000,
      toothHardnessPsi: 200000,
    };
    const out = nswc11GearsModel.calculate(input);

    const lambdaB = (1500 * 60 * 1e6) / 1e8;
    const cgs = 1.0 + Math.pow(1500 / 1800, 0.7);
    const cgp = Math.pow(900 / 1200 / 0.5, 4.69);
    const aeRad = (0.5 * Math.PI) / 180;
    const cga = Math.pow(aeRad / 0.006, 2.36);
    const cgl = Math.pow(2.4e-8 / 1.8e-8, 0.54);
    const cgt = (460 + 180) / 620;
    const expHourly = lambdaB * cgs * cgp * cga * cgl * cgt * 1.25;

    expect(pctError(out.hourlyFailureRatePerMillionHr, expHourly)).toBeLessThan(0.01);
    expect(pctError(out.primaryFailureRate, expHourly)).toBeLessThan(0.01);
    expect(out.primaryUnit).toBe('failures / 10^6 hr');
  });

  it('Gear Case GR-2: Involute spline coupling Sec. 8.5 Eqs. (8-11)..(8-13)', () => {
    const input: Nswc11GearInput = {
      designation: 'Involute Spline GR-2',
      modelKind: 'spline',
      operatingSpeedRpm: 1200,
      designSpeedRpm: 1200,
      operatingLoadLbs: 1000,
      designLoadLbs: 1000,
      misalignmentDeg: 0.5,
      specViscosityLbMinIn2: 2.0e-8,
      usedViscosityLbMinIn2: 2.0e-8,
      operatingTempF: 163,
      agmaServiceFactorCGV: 1.0,
      designLifeRevolutions: 1e8,
      splineLengthIn: 2.0,
      splineDiameterIn: 1.5,
      splineTorqueInLbs: 4000,
      toothHardnessPsi: 200000,
    };
    const out = nswc11GearsModel.calculate(input);

    const aeRad = (0.5 * Math.PI) / 180;
    const phi = (4.85e3 * 200000 * Math.pow(1.5, 3)) / 4000;
    const theta = 7.08e-10 * Math.pow((phi * 2.0) / 1.5, 4.56) * Math.pow(aeRad, -2.36);
    const lambdaGSB = 1e6 / theta;
    const cgs = 1.0 + Math.pow(1200 / 1200, 0.7);
    const cgl = Math.pow(2.0e-8 / 2.0e-8, 0.54);
    const cgt = (460 + 163) / 620;
    const expPrimary = lambdaGSB * cgs * cgl * cgt * 1.0;
    const expHourly = expPrimary * 60 * 1200;

    expect(pctError(out.primaryFailureRate, expPrimary)).toBeLessThan(0.01);
    expect(pctError(out.hourlyFailureRatePerMillionHr, expHourly)).toBeLessThan(0.01);
    expect(out.primaryUnit).toBe('failures / 10^6 rev');
  });

  // ── 5. Threaded Fasteners (NSWC-11 Ch. 16) ────────────────────────────────
  it('Fastener Case FA-1: ISO Class 8.8 M10 Bolt (axial, rolled, normal vib, room temp)', () => {
    const input: Nswc11FastenerInput = {
      designation: 'ISO 8.8 M10x1.5 FA-1',
      gradeId: 'iso-8.8',
      majorDiameterIn: 10 / 25.4,
      threadsPerInch: 25.4 / 1.5,
      effectiveLengthIn: 40 / 25.4,
      appliedTorqueInLb: nmToInLbf(49),
      torqueCoefficientC: 0.2,
      operatingTempF: 120,
      ultimateStrengthKpsi: 116,
      loadType: 'axial',
      impactCategory: 'light',
      vibrationMode: 'normal',
      threadProcess: 'rolled',
      useTableStandardSize: true,
    };
    const out = nswc11FastenersModel.calculate(input);

    // Table 16-5 iso-8.8 lambdaFB = 0.101, CSZ = 1.0, CL = 1.09 (axial UTS <= 220 kpsi), CT = 1.0, CI = 1.0, CK = 3.0
    const expLambda = 0.101 * 1.0 * 1.09 * 1.0 * 1.0 * 3.0;
    expect(pctError(out.failureRatePerMillionHours, expLambda)).toBeLessThan(0.01);
    expect(pctError(out.impliedMeanHours, 1e6 / expLambda)).toBeLessThan(0.01);
  });

  it('Fastener Case FA-2: Grade 10.9 M12 Bolt (bending, cut threads, heavy impact, 700 °F)', () => {
    const input: Nswc11FastenerInput = {
      designation: 'ISO 10.9 High-Temp FA-2',
      gradeId: 'iso-10.9',
      majorDiameterIn: 12 / 25.4,
      threadsPerInch: 25.4 / 1.75,
      effectiveLengthIn: 50 / 25.4,
      appliedTorqueInLb: nmToInLbf(95),
      torqueCoefficientC: 0.2,
      operatingTempF: 700,
      ultimateStrengthKpsi: 151,
      loadType: 'bending',
      impactCategory: 'heavy',
      vibrationMode: 'high',
      threadProcess: 'cut',
      useTableStandardSize: false,
    };
    const out = nswc11FastenersModel.calculate(input);

    const d = 12 / 25.4;
    const csz = Math.pow((0.37 * d) / 0.3, -0.1133);
    const cl = 1.0; // Table 16-6 bending
    const ct = (460 + 700) / 620;
    const ci = 2.5; // heavy + high
    const ck = 3.8; // bracket 4-8 + cut
    const expLambda = 0.072 * csz * cl * ct * ci * ck;

    expect(pctError(out.factors.CSZ, csz)).toBeLessThan(0.01);
    expect(pctError(out.factors.CT, ct)).toBeLessThan(0.01);
    expect(pctError(out.failureRatePerMillionHours, expLambda)).toBeLessThan(0.01);
  });

  // ── 6. Shafts (NSWC-11 Ch. 20) ────────────────────────────────────────────
  it('Shaft Case SH-1: Stepped machined steel shaft Eq. 20-1..20-10 & cycle-to-hour conversion', () => {
    const input: Nswc11ShaftInput = {
      designation: 'Pump Shaft SH-1',
      materialName: 'High Carbon Steel (AISI 1045 / EN8)',
      surfaceFinish: 'machined-cold-drawn',
      applicationKind: 'pump',
      tensileStrengthKpsi: 100,
      modulusElasticityMpsi: 30,
      designCycles: 1e8,
      transmittedHp: 15,
      rpm: 1750,
      radialLoadLb: 150,
      allowableDeflectionIn: 0.007,
      primaryLengthIn: 4.0,
      smallDiameterIn: 1.0,
      shoulderLengthIn: 6.0,
      largeDiameterIn: 1.5,
      filletRadiusIn: 0.12,
      operatingTempF: 180,
      hasGrooves: false,
      grooveDepthIn: 0.08,
      grooveRadiusIn: 0.03,
    };
    const out = nswc11ShaftsModel.calculate(input);

    const lambdaB = 1_000_000 / 1e8; // 0.01 / 10^6 cyc
    const ts = 100;
    const cf = 1.07 - 0.0051 * ts + 2.21e-5 * ts * ts - 3.57e-8 * ts * ts * ts;
    const ct = (460 + 180) / 620;
    const i1 = (Math.PI * Math.pow(1.0, 4)) / 64;
    const i2 = (Math.PI * Math.pow(1.5, 4)) / 64;
    const defl = (150 * Math.pow(4.0, 3)) / (3 * 30e6 * i1);
    const cdy = ((0.0043 * 150) / (30e6 * 0.007)) * (Math.pow(4.0, 3) / i1 + Math.pow(6.0, 3) / i2);
    const rOverD = 0.12 / 1.0;
    const cscr = Math.pow(0.3 / rOverD, 0.2) * Math.pow(1.5 / 1.0, 1 - rOverD);
    const csc = cscr + 1.0; // Eq. (20-9) additive with CSCG = 1.0
    const expCyc = lambdaB * cf * ct * cdy * csc;
    const expHr = expCyc * 60 * 1750;

    expect(pctError(out.cantileverDeflectionIn, defl)).toBeLessThan(0.01);
    expect(pctError(out.factors.Cf, cf)).toBeLessThan(0.01);
    expect(pctError(out.factors.CDY, cdy)).toBeLessThan(0.01);
    expect(pctError(out.factors.CSC, csc)).toBeLessThan(0.01);
    expect(pctError(out.failureRatePerMillionCycles, expCyc)).toBeLessThan(0.01);
    expect(pctError(out.hourlyFailureRatePerMillionHr, expHr)).toBeLessThan(0.01);
  });

  it('Shaft Case SH-2: Ground alloy shaft with grooves at 400 °F (Table 20-4 & Eq. 20-5/20-9)', () => {
    const input: Nswc11ShaftInput = {
      designation: 'Grooved Alloy Shaft SH-2',
      materialName: 'Alloy Steel (AISI 4140 / EN24)',
      surfaceFinish: 'ground',
      applicationKind: 'compressor',
      tensileStrengthKpsi: 140,
      modulusElasticityMpsi: 30,
      designCycles: 1e8,
      transmittedHp: 40,
      rpm: 3000,
      radialLoadLb: 400,
      allowableDeflectionIn: 0.025,
      primaryLengthIn: 5.0,
      smallDiameterIn: 1.5,
      shoulderLengthIn: 5.0,
      largeDiameterIn: 2.0,
      filletRadiusIn: 0.2,
      operatingTempF: 400,
      hasGrooves: true,
      grooveDepthIn: 0.15, // h/d = 0.10
      grooveRadiusIn: 0.15, // h/r = 1.0 => Table 20-4 CSCG = 1.40
    };
    const out = nswc11ShaftsModel.calculate(input);

    expect(out.factors.Cf).toBe(0.89);
    const expCt = (460 + 400) / 620;
    expect(pctError(out.factors.CT, expCt)).toBeLessThan(0.01);
    expect(out.factors.CSCG).toBeCloseTo(1.4, 8);
    expect(out.factors.CSC).toBeCloseTo(out.factors.CSCR + out.factors.CSCG, 8);
  });

  // ── 7. SI <-> Imperial Round-Trip Invariance ──────────────────────────────
  it('preserves model outputs accurately across SI <-> Imperial conversions', () => {
    expect(mmToIn(inToMm(0.75))).toBeCloseTo(0.75, 10);
    expect(inToMm(1.0)).toBeCloseTo(25.4, 10);
    expect(mpaToPsi(psiToMpa(216000))).toBeCloseTo(216000, 6);
    expect(nToLbf(lbfToN(850))).toBeCloseTo(850, 8);
    expect(nmToInLbf(inLbfToNm(3600))).toBeCloseTo(3600, 8);
    expect(kwToHp(hpToKw(25))).toBeCloseTo(25, 8);
    expect(cToF(fToC(212))).toBeCloseTo(212, 8);
    expect(lpmToGpm(gpmToLpm(7.5))).toBeCloseTo(7.5, 8);
    expect(microMToMicroIn(microInToMicroM(32))).toBeCloseTo(32, 8);
    expect(mlMinToIn3Min(in3MinToMlMin(0.05))).toBeCloseTo(0.05, 8);
    expect(tpiToPitchMm(pitchMmToTpi(1.5))).toBeCloseTo(1.5, 8);
    expect(viscPaSToImp(viscImpToPaS(1.8e-8))).toBeCloseTo(1.8e-8, 12);

    const baseFastener: Nswc11FastenerInput = {
      gradeId: 'iso-8.8',
      majorDiameterIn: mmToIn(12),
      threadsPerInch: pitchMmToTpi(1.75),
      effectiveLengthIn: mmToIn(45),
      appliedTorqueInLb: nmToInLbf(85),
      torqueCoefficientC: 0.2,
      operatingTempF: cToF(80),
      ultimateStrengthKpsi: 116,
      loadType: 'axial',
      impactCategory: 'medium',
      vibrationMode: 'normal',
      threadProcess: 'rolled',
      useTableStandardSize: true,
    };
    const siRoundTripped: Nswc11FastenerInput = {
      ...baseFastener,
      majorDiameterIn: mmToIn(inToMm(baseFastener.majorDiameterIn)),
      threadsPerInch: pitchMmToTpi(tpiToPitchMm(baseFastener.threadsPerInch)),
      effectiveLengthIn: mmToIn(inToMm(baseFastener.effectiveLengthIn)),
      appliedTorqueInLb: nmToInLbf(inLbfToNm(baseFastener.appliedTorqueInLb)),
      operatingTempF: cToF(fToC(baseFastener.operatingTempF)),
    };
    const o1 = nswc11FastenersModel.calculate(baseFastener);
    const o2 = nswc11FastenersModel.calculate(siRoundTripped);
    expect(pctError(o2.failureRatePerMillionHours, o1.failureRatePerMillionHours)).toBeLessThan(1e-6);
  });

  // ── 8. Division-by-Zero / NaN / Infinity / Edge Guards ────────────────────
  it('blocks NaN, Infinity, zero, and negative inputs cleanly without throwing or returning NaN', () => {
    const badBearing = iso281Model.calculate({
      bearingKind: 'ball',
      dynamicLoadRatingC_kN: NaN,
      staticLoadRatingC0_kN: 0,
      fatigueLoadLimitPu_kN: -1,
      limitingSpeedRpm: 0,
      equivalentLoadP_kN: 0,
      rpm: 0,
      reliabilityPercent: 90,
      lubricationKappa: 0,
      contaminationEc: -0.2,
    });
    expect(badBearing.validation.valid).toBe(false);
    expect(badBearing.validation.errors.length).toBeGreaterThan(0);
    expect(Number.isNaN(badBearing.l10Hours)).toBe(false);

    const badSpring = nswc11SpringsModel.calculate({
      springType: 'wave-washer',
      modulusRigidityPsi: 0,
      modulusElasticityPsi: Infinity,
      tensileStrengthPsi: 0,
      wireDiameterIn: 0,
      meanCoilDiameterIn: 0,
      activeCoilsNa: 0,
      deflectionIn: -1,
      angularDeflectionRev: 0,
      thicknessIn: 0,
      odIn: 0,
      idIn: 0,
      numberOfWaves: 0,
      lengthIn: 0,
      cycleRateCpm: 0,
      corrosiveFactorCR: 0,
      manufacturingFactorCM: 0,
    });
    expect(badSpring.validation.valid).toBe(false);
    expect(badSpring.validation.errors.some((e) => e.code === 'ERR_SPRING_WAVES')).toBe(true);
    expect(Number.isNaN(badSpring.failureRatePerMillionHours)).toBe(false);

    const badSeal = nswc11SealsModel.calculate({
      sealCategory: 'dynamic',
      pressureDiffPsi: 1000,
      allowableLeakageIn3Min: 0,
      sealInnerDiameterIn: 1.5,
      gasketLengthIn: 4,
      gasketWidthIn: 0.5,
      meyerHardnessPsi: 0,
      contactStressPsi: 0,
      surfaceFinishMicroIn: 0,
      fluidViscosityLbMinIn2: 0,
      ratedTempF: 250,
      operatingTempF: -500,
      filterSizeMicrons: 0,
      flowRateGpm: 0,
      particleFactorN10: 0,
      rotationalSpeedRpm: 0,
      surfaceSpeedFpm: 0,
      unbalanceFactorK: 0,
      designPvPsiFpm: 0,
    });
    expect(badSeal.validation.valid).toBe(false);
    expect(Number.isNaN(badSeal.failureRatePerMillionHours)).toBe(false);

    const badFastener = nswc11FastenersModel.calculate({
      gradeId: 'iso-8.8',
      majorDiameterIn: 0,
      threadsPerInch: 0,
      effectiveLengthIn: 0,
      appliedTorqueInLb: -5,
      torqueCoefficientC: 0,
      operatingTempF: -500,
      ultimateStrengthKpsi: 0,
      loadType: 'axial',
      impactCategory: 'light',
      vibrationMode: 'normal',
      threadProcess: 'rolled',
      useTableStandardSize: false,
    });
    expect(badFastener.validation.valid).toBe(false);
    expect(Number.isNaN(badFastener.failureRatePerMillionHours)).toBe(false);

    const badShaft = nswc11ShaftsModel.calculate({
      surfaceFinish: 'ground',
      applicationKind: 'pump',
      tensileStrengthKpsi: 0,
      modulusElasticityMpsi: 0,
      designCycles: 0,
      transmittedHp: -10,
      rpm: 0,
      radialLoadLb: -1,
      allowableDeflectionIn: 0,
      primaryLengthIn: 0,
      smallDiameterIn: 0,
      shoulderLengthIn: 0,
      largeDiameterIn: 0,
      filletRadiusIn: 0,
      operatingTempF: -500,
      hasGrooves: true,
      grooveDepthIn: 0,
      grooveRadiusIn: 0,
    });
    expect(badShaft.validation.valid).toBe(false);
    expect(Number.isNaN(badShaft.hourlyFailureRatePerMillionHr)).toBe(false);
  });

  // ── 9. KaTeX Calculation Sheet & References Syntax Audit ──────────────────
  it('renders every Calculation Sheet traceStep and every reference equationLatex in KaTeX with zero errors', () => {
    const traceSets = [
      iso281Model.calculate({
        bearingKind: 'roller',
        dynamicLoadRatingC_kN: 44,
        staticLoadRatingC0_kN: 36.5,
        fatigueLoadLimitPu_kN: 4.55,
        limitingSpeedRpm: 12000,
        equivalentLoadP_kN: 10,
        rpm: 1200,
        reliabilityPercent: 95,
        lubricationKappa: 1.5,
        contaminationEc: 0.6,
      }).traceSteps,
      nswc11SpringsModel.calculate({
        springType: 'compression',
        modulusRigidityPsi: 11_500_000,
        modulusElasticityPsi: 28_500_000,
        tensileStrengthPsi: 216_000,
        wireDiameterIn: 0.085,
        meanCoilDiameterIn: 0.58,
        activeCoilsNa: 14,
        deflectionIn: 1.07,
        angularDeflectionRev: 0.25,
        thicknessIn: 0.04,
        odIn: 1,
        idIn: 0.5,
        numberOfWaves: 4,
        lengthIn: 1.5,
        cycleRateCpm: 30,
        corrosiveFactorCR: 1.0,
        manufacturingFactorCM: 1.0,
      }).traceSteps,
      nswc11SealsModel.calculate({
        sealCategory: 'mechanical',
        pressureDiffPsi: 400,
        allowableLeakageIn3Min: 0.055,
        sealInnerDiameterIn: 1.32,
        gasketLengthIn: 4,
        gasketWidthIn: 0.5,
        meyerHardnessPsi: 60000,
        contactStressPsi: 50000,
        surfaceFinishMicroIn: 22,
        fluidViscosityLbMinIn2: 2e-8,
        ratedTempF: 250,
        operatingTempF: 180,
        filterSizeMicrons: 10,
        flowRateGpm: 5,
        particleFactorN10: 0.017,
        rotationalSpeedRpm: 1800,
        surfaceSpeedFpm: 0,
        unbalanceFactorK: 0.5,
        designPvPsiFpm: 150000,
      }).traceSteps,
      nswc11GearsModel.calculate({
        modelKind: 'gear',
        operatingSpeedRpm: 1500,
        designSpeedRpm: 1800,
        operatingLoadLbs: 900,
        designLoadLbs: 1200,
        misalignmentDeg: 0.5,
        specViscosityLbMinIn2: 2e-8,
        usedViscosityLbMinIn2: 1.8e-8,
        operatingTempF: 180,
        agmaServiceFactorCGV: 1.25,
        designLifeRevolutions: 1e8,
        splineLengthIn: 2,
        splineDiameterIn: 1.5,
        splineTorqueInLbs: 5000,
        toothHardnessPsi: 200000,
      }).traceSteps,
      nswc11FastenersModel.calculate({
        gradeId: 'iso-8.8',
        majorDiameterIn: 10 / 25.4,
        threadsPerInch: 25.4 / 1.5,
        effectiveLengthIn: 40 / 25.4,
        appliedTorqueInLb: 430,
        torqueCoefficientC: 0.2,
        operatingTempF: 120,
        ultimateStrengthKpsi: 116,
        loadType: 'axial',
        impactCategory: 'light',
        vibrationMode: 'normal',
        threadProcess: 'rolled',
        useTableStandardSize: true,
      }).traceSteps,
      nswc11ShaftsModel.calculate({
        surfaceFinish: 'ground',
        applicationKind: 'pump',
        tensileStrengthKpsi: 140,
        modulusElasticityMpsi: 30,
        designCycles: 1e8,
        transmittedHp: 15,
        rpm: 1750,
        radialLoadLb: 150,
        allowableDeflectionIn: 0.007,
        primaryLengthIn: 4,
        smallDiameterIn: 1,
        shoulderLengthIn: 6,
        largeDiameterIn: 1.5,
        filletRadiusIn: 0.12,
        operatingTempF: 180,
        hasGrooves: true,
        grooveDepthIn: 0.1,
        grooveRadiusIn: 0.1,
      }).traceSteps,
    ];

    for (const steps of traceSets) {
      for (const step of steps) {
        const htmlFormula = katex.renderToString(traceStringToLatex(step.formulaSymbolic), {
          displayMode: false,
          throwOnError: true,
          strict: false,
        });
        const htmlSub = katex.renderToString(traceStringToLatex(step.formulaSubstituted), {
          displayMode: false,
          throwOnError: true,
          strict: false,
        });
        expect(htmlFormula).not.toContain('katex-error');
        expect(htmlSub).not.toContain('katex-error');
        const labelParts = step.label.split(/(\([^)]*(?:_|\\lambda|λ|ν|θ|φ|κ|σ)[^)]*\))/g);
        for (const part of labelParts) {
          if (part.startsWith('(') && part.endsWith(')') && /[_λνθφκσ]/.test(part)) {
            const htmlLbl = katex.renderToString(traceStringToLatex(part.slice(1, -1)), {
              displayMode: false,
              throwOnError: true,
              strict: false,
            });
            expect(htmlLbl).not.toContain('katex-error');
          }
        }
      }
    }

    for (const ref of referencesData) {
      const htmlRef = katex.renderToString(ref.equationLatex, {
        displayMode: true,
        throwOnError: true,
        strict: false,
      });
      expect(htmlRef).not.toContain('katex-error');
    }
  });
});
