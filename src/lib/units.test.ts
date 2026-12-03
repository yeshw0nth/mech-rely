import { describe, expect, it } from 'vitest';
import {
  cToF,
  fToC,
  gpmToLpm,
  inLbfToNm,
  inToMm,
  lbfToN,
  lpmToGpm,
  microInToMicroM,
  microMToMicroIn,
  mmToIn,
  mpaToPsi,
  nToLbf,
  nmToInLbf,
  psiToMpa,
  viscImpToPaS,
  viscPaSToImp,
} from './units';

describe('SI / Imperial unit conversions', () => {
  it('round-trips length, pressure, force, torque, temperature, flow, surface finish, and viscosity accurately', () => {
    expect(mmToIn(inToMm(0.58))).toBeCloseTo(0.58, 8);
    expect(mpaToPsi(psiToMpa(227000))).toBeCloseTo(227000, 6);
    expect(nToLbf(lbfToN(1200))).toBeCloseTo(1200, 8);
    expect(nmToInLbf(inLbfToNm(4800))).toBeCloseTo(4800, 8);
    expect(cToF(fToC(250))).toBeCloseTo(250, 8);
    expect(lpmToGpm(gpmToLpm(12))).toBeCloseTo(12, 8);
    expect(microMToMicroIn(microInToMicroM(16))).toBeCloseTo(16, 8);
    expect(viscPaSToImp(viscImpToPaS(2e-8))).toBeCloseTo(2e-8, 12);
  });
});
