import { describe, expect, it } from 'vitest';
import { nswc11FastenersModel, type Nswc11FastenerInput } from './nswc11_fasteners';
import { nswc11GearsModel, type Nswc11GearInput } from './nswc11_gears';
import { nswc11SealsModel, type Nswc11SealInput } from './nswc11_seals';
import { nswc11ShaftsModel, type Nswc11ShaftInput } from './nswc11_shafts';
import { nswc11SpringsModel, type Nswc11SpringInput } from './nswc11_springs';

const BASE_SPRING: Nswc11SpringInput = {
  designation: 'Nominal Compression Spring',
  springType: 'compression',
  modulusRigidityPsi: 11_500_000,
  modulusElasticityPsi: 28_500_000,
  tensileStrengthPsi: 190_000,
  wireDiameterIn: 0.085,
  meanCoilDiameterIn: 0.58,
  activeCoilsNa: 14,
  deflectionIn: 1.07,
  angularDeflectionRev: 0.667,
  thicknessIn: 0.025,
  odIn: 1.2,
  idIn: 0.6,
  numberOfWaves: 5,
  lengthIn: 1.2,
  cycleRateCpm: 300,
  corrosiveFactorCR: 1.0,
  manufacturingFactorCM: 1.0,
};

const BASE_SEAL: Nswc11SealInput = {
  designation: 'Static Circular Seal',
  sealCategory: 'static-circular',
  pressureDiffPsi: 1500,
  allowableLeakageIn3Min: 0.055,
  sealInnerDiameterIn: 1.0,
  gasketLengthIn: 4.0,
  gasketWidthIn: 0.5,
  meyerHardnessPsi: 550,
  contactStressPsi: 1000,
  surfaceFinishMicroIn: 15,
  fluidViscosityLbMinIn2: 2e-8,
  ratedTempF: 250,
  operatingTempF: 250,
  filterSizeMicrons: 10,
  flowRateGpm: 10,
  particleFactorN10: 0.01,
  rotationalSpeedRpm: 1800,
  surfaceSpeedFpm: 700,
  unbalanceFactorK: 0.4,
  designPvPsiFpm: 50000,
  pvLimitPsiFpm: 543000,
};

const BASE_GEAR: Nswc11GearInput = {
  designation: 'Spur Gear Baseline',
  modelKind: 'gear',
  operatingSpeedRpm: 1000,
  designSpeedRpm: 1000,
  operatingLoadLbs: 500,
  designLoadLbs: 1000,
  misalignmentDeg: 0.343774677, // 0.006 rad => C_GA = 1.0
  specViscosityLbMinIn2: 2e-6,
  usedViscosityLbMinIn2: 2e-6,
  operatingTempF: 150,
  agmaServiceFactorCGV: 1.0,
  designLifeRevolutions: 1e8,
  splineLengthIn: 2.0,
  splineDiameterIn: 1.5,
  splineTorqueInLbs: 5000,
  toothHardnessPsi: 300_000,
};

describe('NSWC-11 Springs module', () => {
  it('computes exact nominal compression spring baseline (all normalized C-factors near 1.0)', () => {
    const out = nswc11SpringsModel.calculate(BASE_SPRING);
    expect(out.validation.valid).toBe(true);
    expect(out.factors.CG).toBeCloseTo(1.0, 6);
    expect(out.factors.CDW).toBeCloseTo(1.0, 6);
    expect(out.factors.CDC).toBeCloseTo(1.0, 6);
    expect(out.factors.CN).toBeCloseTo(1.0, 6);
    expect(out.factors.CY).toBeCloseTo(1.0, 6);
    expect(out.factors.CL).toBeCloseTo(1.0, 6);
    expect(out.factors.CCS).toBeCloseTo(1.0, 6);
    // r = 0.58/0.085 = 6.8235 -> KW = (27.294-1)/(27.294-4) + 0.615/6.8235 = 1.21889
    const expectedR = 0.58 / 0.085;
    const expectedKW = (4 * expectedR - 1) / (4 * expectedR - 4) + 0.615 / expectedR;
    const expectedCK = Math.pow(expectedKW / 1.219, 3);
    expect(out.failureRatePerMillionHours).toBeCloseTo(23.8 * expectedCK, 4);
    expect(out.traceSteps).toHaveLength(6);
  });

  it('computes Belleville washer C_S and Wave washer C_NW accurately', () => {
    const belleville = nswc11SpringsModel.calculate({
      ...BASE_SPRING,
      springType: 'belleville-washer',
      odIn: 1.2,
      idIn: 0.6, // R = 2.0
      deflectionIn: 0.055,
    });
    expect(belleville.bellevilleRatioR).toBeCloseTo(2.0, 6);
    expect(belleville.factors.CS).toBeCloseTo(1.1573, 3);
    expect(belleville.failureRatePerMillionHours).toBeCloseTo(2.6 * belleville.factors.CS!, 4);

    const wave = nswc11SpringsModel.calculate({
      ...BASE_SPRING,
      springType: 'wave-washer',
      numberOfWaves: 4,
      deflectionIn: 0.055,
    });
    expect(wave.factors.CNW).toBeCloseTo(1.5625, 4);
    expect(wave.failureRatePerMillionHours).toBeCloseTo(1.9 * 1.5625, 4);
  });
});

describe('NSWC-11 Seals module', () => {
  it('computes exact static circular seal failure rate and factors', () => {
    const out = nswc11SealsModel.calculate(BASE_SEAL);
    expect(out.validation.valid).toBe(true);
    expect(out.factors.CP).toBe(0.25);
    expect(out.factors.CQ).toBeCloseTo(1.0, 6);
    expect(out.factors.CDL).toBeCloseTo(1.42, 6);
    expect(out.factors.CH).toBeCloseTo(1.0, 6);
    expect(out.factors.CF).toBe(0.25);
    expect(out.factors.CV).toBeCloseTo(1.0, 6);
    expect(out.factors.CT).toBeCloseTo(1.0, 6);
    expect(out.factors.CN).toBeCloseTo(0.1, 6);
    const expected = 2.4 * 0.25 * 1.0 * 1.42 * 1.0 * 0.25 * 1.0 * 1.0 * 0.1;
    expect(out.failureRatePerMillionHours).toBeCloseTo(expected, 6);
  });

  it('switches dynamic seals to PV regime above 800 RPM and warns when T_O > T_R', () => {
    const out = nswc11SealsModel.calculate({
      ...BASE_SEAL,
      sealCategory: 'dynamic',
      rotationalSpeedRpm: 1500,
      operatingTempF: 280, // > 250 rated
    });
    expect(out.isHighSpeedDynamicRegime).toBe(true);
    expect(out.factors.CP).toBe(1.0);
    expect(out.factors.CDL).toBe(1.0);
    expect(out.factors.CH).toBe(1.0);
    expect(out.validation.warnings.some((w) => w.code === 'WARN_SEAL_OVERTEMP')).toBe(true);
  });
});

describe('NSWC-11 Gears & Splines module', () => {
  it('computes exact gear failure rate (Eq. 8-2) with 10^6 unit conversion', () => {
    const out = nswc11GearsModel.calculate(BASE_GEAR);
    // lambdaGB = (1000 * 60 * 1e6) / 1e8 = 600 failures/10^6 hr
    // CGS = 1 + 1^0.7 = 2.0, CGP = (0.5/0.5)^4.69 = 1.0, CGA = 1.0, CGL = 1.0, CGT = 1.0, CGV = 1.0
    expect(out.baseFailureRateLambdaB).toBeCloseTo(600, 6);
    expect(out.factors.CGS).toBeCloseTo(2.0, 6);
    expect(out.factors.CGP).toBeCloseTo(1.0, 6);
    expect(out.factors.CGA).toBeCloseTo(1.0, 4);
    expect(out.primaryFailureRate).toBeCloseTo(1200, 2);
  });

  it('computes Canterbury-Lowther spline reliability (Eqs. 8-11 to 8-13)', () => {
    const out = nswc11GearsModel.calculate({
      ...BASE_GEAR,
      modelKind: 'spline',
      splineLengthIn: 2.0,
      splineDiameterIn: 1.5,
      splineTorqueInLbs: 5000,
      toothHardnessPsi: 300000,
      misalignmentDeg: 0.5,
    });
    expect(out.validation.valid).toBe(true);
    expect(out.splineLoadFactorPhi).toBeGreaterThan(0);
    expect(out.splineLifeRevolutionsTheta).toBeGreaterThan(0);
    expect(out.primaryUnit).toBe('failures / 10^6 rev');
    expect(out.traceSteps).toHaveLength(5);
  });
});

describe('NSWC-11 Ch. 16 Fasteners & Ch. 20 Shafts modules', () => {
  it('computes ISO 8.8 fastener failure rate (Eq. 16-6) and flags >400 F thermal warning', () => {
    const baseFastener: Nswc11FastenerInput = {
      designation: 'M10 ISO 8.8 Benchmark Bolt',
      gradeId: 'iso-8.8',
      majorDiameterIn: 10 / 25.4,
      threadsPerInch: 25.4 / 1.5,
      effectiveLengthIn: 45 / 25.4,
      appliedTorqueInLb: 48 / 0.112984829,
      torqueCoefficientC: 0.20,
      operatingTempF: 150,
      ultimateStrengthKpsi: 116,
      loadType: 'axial',
      impactCategory: 'medium',
      vibrationMode: 'normal',
      threadProcess: 'rolled',
      useTableStandardSize: true,
    };
    const out = nswc11FastenersModel.calculate(baseFastener);
    expect(out.validation.valid).toBe(true);
    expect(out.baseFailureRateLambdaB).toBe(0.101);
    expect(out.factors.CSZ).toBe(1.0);
    expect(out.factors.CL).toBe(1.09);
    expect(out.factors.CT).toBe(1.0);
    expect(out.factors.CI).toBe(1.25);
    expect(out.factors.CK).toBe(3.0);
    expect(out.failureRatePerMillionHours).toBeCloseTo(0.4128375, 6);
    expect(out.traceSteps).toHaveLength(6);

    const hotOut = nswc11FastenersModel.calculate({
      ...baseFastener,
      operatingTempF: 450,
    });
    expect(hotOut.factors.CT).toBeCloseTo((460 + 450) / 620, 6);
    expect(
      hotOut.validation.warnings.some((w) => w.code === 'WARN_FASTENER_THERMAL_PRELOAD')
    ).toBe(true);
  });

  it('computes stepped shaft Eq. (20-3) with Table 20-3/20-4/20-6 and hourly conversion', () => {
    const shaft: Nswc11ShaftInput = {
      designation: 'Stepped Ground Pump Shaft',
      materialName: 'Alloy Steel (AISI 4140 / EN24)',
      surfaceFinish: 'ground',
      applicationKind: 'pump',
      tensileStrengthKpsi: 100,
      modulusElasticityMpsi: 30,
      designCycles: 1e9,
      transmittedHp: 10,
      rpm: 1000,
      radialLoadLb: 500,
      allowableDeflectionIn: 0.007,
      primaryLengthIn: 6.0,
      smallDiameterIn: 1.0,
      shoulderLengthIn: 0.0,
      largeDiameterIn: 1.2,
      filletRadiusIn: 0.1,
      operatingTempF: 150,
      hasGrooves: false,
      grooveDepthIn: 0.05,
      grooveRadiusIn: 0.025,
    };
    const out = nswc11ShaftsModel.calculate(shaft);
    expect(out.validation.valid).toBe(true);
    expect(out.baseFailureRatePerMillionCycles).toBeCloseTo(0.001, 6);
    expect(out.factors.Cf).toBe(0.89);
    expect(out.factors.CT).toBe(1.0);
    expect(out.factors.CSCG).toBe(1.0);
    expect(out.hourlyFailureRatePerMillionHr).toBeCloseTo(5.936993, 4);
    expect(out.traceSteps).toHaveLength(6);

    const grooved = nswc11ShaftsModel.calculate({
      ...shaft,
      hasGrooves: true,
      grooveDepthIn: 0.1,
      grooveRadiusIn: 0.05, // h/D=0.10, h/r=2.0 -> 1.70
    });
    expect(grooved.factors.CSCG).toBeCloseTo(1.70, 3);
  });
});
