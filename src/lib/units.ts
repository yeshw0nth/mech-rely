export type UnitSystem = 'imperial' | 'si';

export const IN_TO_MM = 25.4;
export const PSI_TO_MPA = 0.006894757293168361;
export const LBF_TO_N = 4.4482216152605;
export const IN_LBF_TO_NM = 0.1129848290276167;
export const GPM_TO_LPM = 3.785411784;
export const MICROIN_TO_MICROM = 0.0254;
export const IN3MIN_TO_MLMIN = 16.387064;
export const LBFMIN_IN2_TO_PAS = 413685.4375901017;
export const PSI_FPM_TO_MPA_MS = 3.5025367049296e-5;

export function roundClean(val: number, decimals = 4): number {
  if (!Number.isFinite(val)) return 0;
  return Number(val.toFixed(decimals));
}

export function inToMm(inches: number): number {
  return inches * IN_TO_MM;
}
export function mmToIn(mm: number): number {
  return mm / IN_TO_MM;
}

export function psiToMpa(psi: number): number {
  return psi * PSI_TO_MPA;
}
export function mpaToPsi(mpa: number): number {
  return mpa / PSI_TO_MPA;
}

export function lbfToN(lbf: number): number {
  return lbf * LBF_TO_N;
}
export function nToLbf(n: number): number {
  return n / LBF_TO_N;
}

export function inLbfToNm(inLbf: number): number {
  return inLbf * IN_LBF_TO_NM;
}
export function nmToInLbf(nm: number): number {
  return nm / IN_LBF_TO_NM;
}

export function fToC(degF: number): number {
  return ((degF - 32) * 5) / 9;
}
export function cToF(degC: number): number {
  return (degC * 9) / 5 + 32;
}

export function gpmToLpm(gpm: number): number {
  return gpm * GPM_TO_LPM;
}
export function lpmToGpm(lpm: number): number {
  return lpm / GPM_TO_LPM;
}

export function microInToMicroM(microIn: number): number {
  return microIn * MICROIN_TO_MICROM;
}
export function microMToMicroIn(microM: number): number {
  return microM / MICROIN_TO_MICROM;
}

export function in3MinToMlMin(in3Min: number): number {
  return in3Min * IN3MIN_TO_MLMIN;
}
export function mlMinToIn3Min(mlMin: number): number {
  return mlMin / IN3MIN_TO_MLMIN;
}

export function viscImpToPaS(lbfMinIn2: number): number {
  return lbfMinIn2 * LBFMIN_IN2_TO_PAS;
}
export function viscPaSToImp(paS: number): number {
  return paS / LBFMIN_IN2_TO_PAS;
}

export function pvImpToSi(psiFpm: number): number {
  return psiFpm * PSI_FPM_TO_MPA_MS;
}
export function pvSiToImp(mpaMs: number): number {
  return mpaMs / PSI_FPM_TO_MPA_MS;
}

export const HP_TO_KW = 0.7456998715822702;

export function hpToKw(hp: number): number {
  return hp * HP_TO_KW;
}
export function kwToHp(kw: number): number {
  return kw / HP_TO_KW;
}

export function tpiToPitchMm(tpi: number): number {
  return tpi > 0 ? IN_TO_MM / tpi : 0;
}
export function pitchMmToTpi(pitchMm: number): number {
  return pitchMm > 0 ? IN_TO_MM / pitchMm : 0;
}
