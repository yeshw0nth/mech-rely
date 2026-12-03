import type { BearingKind, Iso281Input } from '../lib/models/iso281';
import type {
  FastenerImpactCategory,
  FastenerLoadType,
  FastenerThreadProcess,
  FastenerVibrationMode,
  Nswc11FastenerInput,
} from '../lib/models/nswc11_fasteners';
import type { Nswc11GearInput } from '../lib/models/nswc11_gears';
import type { Nswc11SealInput } from '../lib/models/nswc11_seals';
import type {
  Nswc11ShaftInput,
  ShaftApplicationKind,
  ShaftSurfaceFinish,
} from '../lib/models/nswc11_shafts';
import type { Nswc11SpringInput } from '../lib/models/nswc11_springs';

export type NavTab = 'calculator' | 'catalogue' | 'references' | 'benchmarks' | 'history';

export type ActiveModelDomain = 'bearing' | 'spring' | 'seal' | 'gear' | 'fastener' | 'shaft';

export interface BearingComponent {
  id: string;
  designation: string;
  manufacturer: string;
  category: 'bearing';
  subType: string;
  bearingKind: BearingKind;
  boreMm: number;
  odMm: number;
  widthMm: number;
  dynamicLoadRatingC_kN: number;
  staticLoadRatingC0_kN: number;
  fatigueLoadLimitPu_kN: number;
  limitingSpeedRpm: number;
  referenceSpeedRpm: number;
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

export interface FastenerComponent {
  id: string;
  designation: string;
  category: 'fastener';
  applicationTag: string;
  subType: string;
  referenceModelId: string;
  gradeId: string;
  diameterMm: number;
  pitchMm: number;
  lengthMm: number;
  torqueNm: number;
  torqueCoeffC: number;
  operatingTempF: number;
  ultimateStrengthKpsi: number;
  loadType: FastenerLoadType;
  impactCategory: FastenerImpactCategory;
  vibrationMode: FastenerVibrationMode;
  threadProcess: FastenerThreadProcess;
  notes: string;
}

export interface ShaftComponent {
  id: string;
  designation: string;
  category: 'shaft';
  applicationTag: string;
  subType: string;
  referenceModelId: string;
  materialName: string;
  surfaceFinish: ShaftSurfaceFinish;
  applicationKind: ShaftApplicationKind;
  tensileStrengthKpsi: number;
  modulusElasticityMpsi: number;
  designCycles: number;
  powerKw: number;
  rpm: number;
  radialLoadN: number;
  allowableDeflectionMm: number;
  primaryLengthMm: number;
  smallDiameterMm: number;
  shoulderLengthMm: number;
  largeDiameterMm: number;
  filletRadiusMm: number;
  operatingTempF: number;
  notes: string;
}

export interface ComponentCatalog {
  bearings: BearingComponent[];
  springs: SpringComponent[];
  seals: SealComponent[];
  gears: GearComponent[];
  fasteners: FastenerComponent[];
  shafts: ShaftComponent[];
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

export type AnyModelInput =
  | Iso281Input
  | Nswc11SpringInput
  | Nswc11SealInput
  | Nswc11GearInput
  | Nswc11FastenerInput
  | Nswc11ShaftInput;

export interface HistoryEntry {
  id: string;
  timestampIso: string;
  component: string;
  modelDomain: ActiveModelDomain;
  modelVersion: string;
  referenceId: string;
  inputs: AnyModelInput;
  outputs: {
    primaryLabel: string;
    primaryValue: string;
    secondaryLabel: string;
    secondaryValue: string;
    tertiaryLabel?: string;
    tertiaryValue?: string;
  };
  warningCount: number;
  hasCriticalGuardrail: boolean;
  autoSaved?: boolean;
}
