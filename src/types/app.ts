import type { Iso281Input, Iso281Output } from '../lib/models/iso281';

export type NavTab =
  | 'calculator'
  | 'catalogue'
  | 'references'
  | 'benchmarks'
  | 'history';

export interface BearingComponent {
  id: string;
  designation: string;
  manufacturer: string;
  category: 'bearing';
  subType: string;
  bearingKind: 'ball' | 'roller';
  boreMm: number;
  odMm: number;
  widthMm: number;
  dynamicLoadRatingC_kN: number;
  staticLoadRatingC0_kN: number;
  fatigueLoadLimitPu_kN: number;
  limitingSpeedRpm: number;
  referenceSpeedRpm?: number;
  notes: string;
}

export interface SpringComponent {
  id: string;
  designation: string;
  category: 'spring';
  subType: string;
  referenceModelId: string;
  material: string;
  wireDiameterIn?: number;
  meanCoilDiameterIn?: number;
  activeCoilsNa?: number;
  odIn?: number;
  idIn?: number;
  thicknessIn?: number;
  deflectionIn: number;
  cycleRateCpm: number;
  tensileStrengthPsi: number;
  modulusRigidityPsi?: number;
  modulusElasticityPsi?: number;
  notes: string;
}

export interface SealComponent {
  id: string;
  designation: string;
  category: 'seal';
  subType: string;
  referenceModelId: string;
  material: string;
  ratedTempF: number;
  innerDiameterIn?: number;
  shaftDiameterIn?: number;
  pressureDiffPsi: number;
  surfaceFinishMicroIn: number;
  allowableLeakageIn3Min?: number;
  fluid?: string;
  frictionCoeff?: number;
  pvLimitPsiFpm?: number;
  balanceFactorK?: number;
  notes: string;
}

export interface GearComponent {
  id: string;
  designation: string;
  category: 'gear';
  subType: string;
  referenceModelId: string;
  designSpeedRpm: number;
  designLoadLbs: number;
  misalignmentDeg: number;
  lubricant: string;
  agmaServiceFactor: number;
  notes: string;
}

export interface ComponentCatalogueData {
  bearings: BearingComponent[];
  springs: SpringComponent[];
  seals: SealComponent[];
  gears: GearComponent[];
}

export interface ReferenceModelEntry {
  id: string;
  standardTitle: string;
  chapter: string;
  section: string;
  equationLatex: string;
  assumptions: string[];
  limits: string[];
}

export interface HistoryEntry {
  id: string;
  timestampIso: string;
  input: Iso281Input;
  output: Pick<
    Iso281Output,
    | 'l10MillionRev'
    | 'l10Hours'
    | 'a1'
    | 'aIso'
    | 'l10mMillionRev'
    | 'l10mHours'
    | 'staticSafetyFactorS0'
  >;
  warningCount: number;
  criticalCount: number;
}
