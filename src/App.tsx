import { useCallback, useEffect, useMemo, useState } from 'react';
import componentsData from './data/components.json';
import referencesData from './data/references.json';
import { BenchmarksView } from './components/BenchmarksView';
import { CalculatorView } from './components/CalculatorView';
import { CatalogueView } from './components/CatalogueView';
import { Header } from './components/Header';
import {
  PrintReportFooter,
  PrintReportHeader,
  type PrintReportData,
} from './components/PrintReport';
import { ReferenceLibraryView } from './components/ReferenceLibraryView';
import { Sidebar } from './components/Sidebar';
import { FastenerCalculatorPanel } from './components/panels/FastenerCalculatorPanel';
import { GearCalculatorPanel } from './components/panels/GearCalculatorPanel';
import { SealCalculatorPanel } from './components/panels/SealCalculatorPanel';
import { ShaftCalculatorPanel } from './components/panels/ShaftCalculatorPanel';
import { SpringCalculatorPanel } from './components/panels/SpringCalculatorPanel';
import { HistoryDrawer, QuickCatalogueDrawer } from './components/ui/WorkbenchDrawers';
import {
  fToC,
  gpmToLpm,
  hpToKw,
  in3MinToMlMin,
  inLbfToNm,
  inToMm,
  kwToHp,
  lbfToN,
  microInToMicroM,
  mmToIn,
  nToLbf,
  nmToInLbf,
  pitchMmToTpi,
  psiToMpa,
  pvImpToSi,
  roundClean,
  type UnitSystem,
} from './lib/units';
import { iso281Model, type Iso281Input } from './lib/models/iso281';
import {
  nswc11FastenersModel,
  type Nswc11FastenerInput,
} from './lib/models/nswc11_fasteners';
import { nswc11GearsModel, type Nswc11GearInput } from './lib/models/nswc11_gears';
import {
  nswc11SealsModel,
  type Nswc11SealInput,
  type SealCategory,
} from './lib/models/nswc11_seals';
import {
  nswc11ShaftsModel,
  type Nswc11ShaftInput,
} from './lib/models/nswc11_shafts';
import {
  SPRING_REFERENCE_IDS,
  nswc11SpringsModel,
  type Nswc11SpringInput,
  type SpringType,
} from './lib/models/nswc11_springs';
import type {
  ActiveModelDomain,
  AnyModelInput,
  BearingComponent,
  ComponentCatalog,
  FastenerComponent,
  GearComponent,
  HistoryEntry,
  NavTab,
  ReferenceModelEntry,
  SealComponent,
  ShaftComponent,
  SpringComponent,
} from './types/domain';

const catalog = componentsData as ComponentCatalog;
const references = referencesData as ReferenceModelEntry[];
const HISTORY_STORAGE_KEY = 'mech-rely-lite-history-v2';

function bearingToDefaultInput(b: BearingComponent): Iso281Input {
  return {
    designation: b.designation,
    bearingKind: b.bearingKind,
    dynamicLoadRatingC_kN: b.dynamicLoadRatingC_kN,
    staticLoadRatingC0_kN: b.staticLoadRatingC0_kN,
    fatigueLoadLimitPu_kN: b.fatigueLoadLimitPu_kN,
    limitingSpeedRpm: b.limitingSpeedRpm,
    equivalentLoadP_kN: Number((b.dynamicLoadRatingC_kN * 0.17).toFixed(2)),
    rpm: 1450,
    reliabilityPercent: 90,
    lubricationKappa: 1.5,
    contaminationEc: 0.6,
  };
}

const DEFAULT_SPRING_INPUT: Nswc11SpringInput = {
  designation: catalog.springs[0]?.designation ?? 'Hydraulic Relief Valve Spring (SS 302)',
  springType: 'compression',
  materialName: 'Stainless Steel 302',
  modulusRigidityPsi: catalog.springs[0]?.modulusRigidityPsi ?? 10_000_000,
  modulusElasticityPsi: 28_000_000,
  tensileStrengthPsi: catalog.springs[0]?.tensileStrengthPsi ?? 227_000,
  wireDiameterIn: catalog.springs[0]?.wireDiameterIn ?? 0.085,
  meanCoilDiameterIn: catalog.springs[0]?.meanCoilDiameterIn ?? 0.58,
  activeCoilsNa: catalog.springs[0]?.activeCoilsNa ?? 14,
  deflectionIn: catalog.springs[0]?.deflectionIn ?? 0.85,
  angularDeflectionRev: 0.5,
  thicknessIn: 0.025,
  odIn: 1.2,
  idIn: 0.6,
  numberOfWaves: 5,
  lengthIn: 1.2,
  cycleRateCpm: catalog.springs[0]?.cycleRateCpm ?? 120,
  corrosiveFactorCR: 1.0,
  manufacturingFactorCM: 1.0,
};

const DEFAULT_SEAL_INPUT: Nswc11SealInput = {
  designation: catalog.seals[0]?.designation ?? 'AS568-222 Flange O-Ring (Fluorocarbon)',
  sealCategory: 'static-circular',
  pressureDiffPsi: catalog.seals[0]?.pressureDiffPsi ?? 1200,
  allowableLeakageIn3Min: catalog.seals[0]?.allowableLeakageIn3Min ?? 0.01,
  sealInnerDiameterIn: catalog.seals[0]?.innerDiameterIn ?? 1.484,
  gasketLengthIn: 4.0,
  gasketWidthIn: 0.5,
  meyerHardnessPsi: 650,
  contactStressPsi: 1200,
  surfaceFinishMicroIn: catalog.seals[0]?.surfaceFinishMicroIn ?? 16,
  fluidViscosityLbMinIn2: 3e-8,
  cNuOverride: 0.6643,
  ratedTempF: catalog.seals[0]?.ratedTempF ?? 475,
  operatingTempF: 180,
  filterSizeMicrons: 10,
  flowRateGpm: 12,
  particleFactorN10: 0.017,
  rotationalSpeedRpm: 1800,
  surfaceSpeedFpm: 700,
  unbalanceFactorK: 0.4,
  designPvPsiFpm: 50000,
  pvLimitPsiFpm: 543000,
};

const DEFAULT_GEAR_INPUT: Nswc11GearInput = {
  designation: catalog.gears[0]?.designation ?? '20-Tooth Spur Pinion (AGMA Grade 10, 4140 Steel)',
  modelKind: 'gear',
  operatingSpeedRpm: 1450,
  designSpeedRpm: catalog.gears[0]?.designSpeedRpm ?? 1800,
  operatingLoadLbs: 720,
  designLoadLbs: catalog.gears[0]?.designLoadLbs ?? 1200,
  misalignmentDeg: catalog.gears[0]?.misalignmentDeg ?? 0.25,
  specViscosityLbMinIn2: 2.5e-6,
  usedViscosityLbMinIn2: 2.2e-6,
  operatingTempF: 175,
  agmaServiceFactorCGV: catalog.gears[0]?.agmaServiceFactor ?? 1.25,
  designLifeRevolutions: 1e8,
  splineLengthIn: 2.0,
  splineDiameterIn: 1.5,
  splineTorqueInLbs: 4800,
  toothHardnessPsi: 300_000,
};

const DEFAULT_FASTENER: FastenerComponent | undefined = catalog.fasteners[2] ?? catalog.fasteners[0];
const DEFAULT_FASTENER_INPUT: Nswc11FastenerInput = {
  designation: DEFAULT_FASTENER?.designation ?? 'M10 × 1.5 Casing Stud (ISO 8.8)',
  gradeId: DEFAULT_FASTENER?.gradeId ?? 'iso-8.8',
  majorDiameterIn: mmToIn(DEFAULT_FASTENER?.diameterMm ?? 10),
  threadsPerInch: pitchMmToTpi(DEFAULT_FASTENER?.pitchMm ?? 1.5),
  effectiveLengthIn: mmToIn(DEFAULT_FASTENER?.lengthMm ?? 45),
  appliedTorqueInLb: nmToInLbf(DEFAULT_FASTENER?.torqueNm ?? 48),
  torqueCoefficientC: DEFAULT_FASTENER?.torqueCoeffC ?? 0.20,
  operatingTempF: DEFAULT_FASTENER?.operatingTempF ?? 150,
  ultimateStrengthKpsi: DEFAULT_FASTENER?.ultimateStrengthKpsi ?? 116,
  loadType: DEFAULT_FASTENER?.loadType ?? 'axial',
  impactCategory: DEFAULT_FASTENER?.impactCategory ?? 'medium',
  vibrationMode: DEFAULT_FASTENER?.vibrationMode ?? 'normal',
  threadProcess: DEFAULT_FASTENER?.threadProcess ?? 'rolled',
  useTableStandardSize: true,
};

const DEFAULT_SHAFT: ShaftComponent | undefined = catalog.shafts[1] ?? catalog.shafts[0];
const DEFAULT_SHAFT_INPUT: Nswc11ShaftInput = {
  designation: DEFAULT_SHAFT?.designation ?? '30 mm EN8 / AISI 1045 Impeller Shaft',
  materialName: DEFAULT_SHAFT?.materialName ?? 'High Carbon Steel (AISI 1045 / EN8)',
  surfaceFinish: DEFAULT_SHAFT?.surfaceFinish ?? 'ground',
  applicationKind: DEFAULT_SHAFT?.applicationKind ?? 'pump',
  tensileStrengthKpsi: DEFAULT_SHAFT?.tensileStrengthKpsi ?? 100,
  modulusElasticityMpsi: DEFAULT_SHAFT?.modulusElasticityMpsi ?? 30,
  designCycles: DEFAULT_SHAFT?.designCycles ?? 1_000_000_000,
  transmittedHp: kwToHp(DEFAULT_SHAFT?.powerKw ?? 11),
  rpm: DEFAULT_SHAFT?.rpm ?? 1450,
  radialLoadLb: nToLbf(DEFAULT_SHAFT?.radialLoadN ?? 1100),
  allowableDeflectionIn: mmToIn(DEFAULT_SHAFT?.allowableDeflectionMm ?? 0.178),
  primaryLengthIn: mmToIn(DEFAULT_SHAFT?.primaryLengthMm ?? 150),
  smallDiameterIn: mmToIn(DEFAULT_SHAFT?.smallDiameterMm ?? 30),
  shoulderLengthIn: mmToIn(DEFAULT_SHAFT?.shoulderLengthMm ?? 100),
  largeDiameterIn: mmToIn(DEFAULT_SHAFT?.largeDiameterMm ?? 36),
  filletRadiusIn: mmToIn(DEFAULT_SHAFT?.filletRadiusMm ?? 3.0),
  operatingTempF: DEFAULT_SHAFT?.operatingTempF ?? 150,
  hasGrooves: false,
  grooveDepthIn: 0.05,
  grooveRadiusIn: 0.025,
};

export function App() {
  const defaultBearing =
    catalog.bearings.find((b) => b.id === 'skf-6206') ?? catalog.bearings[0];

  const [activeTab, setActiveTab] = useState<NavTab>('calculator');
  const [activeDomain, setActiveDomain] = useState<ActiveModelDomain>('bearing');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('si');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [quickCatalogueOpen, setQuickCatalogueOpen] = useState(false);
  const [selectedBearingId, setSelectedBearingId] = useState<string>(defaultBearing.id);
  const [highlightedRefId, setHighlightedRefId] = useState<string | null>(null);

  const [isoInput, setIsoInput] = useState<Iso281Input>(() =>
    bearingToDefaultInput(defaultBearing)
  );
  const [springInput, setSpringInput] = useState<Nswc11SpringInput>(DEFAULT_SPRING_INPUT);
  const [sealInput, setSealInput] = useState<Nswc11SealInput>(DEFAULT_SEAL_INPUT);
  const [gearInput, setGearInput] = useState<Nswc11GearInput>(DEFAULT_GEAR_INPUT);
  const [fastenerInput, setFastenerInput] =
    useState<Nswc11FastenerInput>(DEFAULT_FASTENER_INPUT);
  const [shaftInput, setShaftInput] = useState<Nswc11ShaftInput>(DEFAULT_SHAFT_INPUT);

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const buildHistoryEntry = useCallback(
    (domain: ActiveModelDomain, autoSaved: boolean): HistoryEntry | null => {
      const now = new Date().toISOString();
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (domain === 'bearing') {
        const out = iso281Model.calculate(isoInput);
        if (!out.validation.valid) return null;
        return {
          id,
          timestampIso: now,
          component: isoInput.designation || 'Custom Bearing',
          modelDomain: 'bearing',
          modelVersion: iso281Model.version,
          referenceId: iso281Model.referenceId,
          inputs: { ...isoInput },
          outputs: {
            primaryLabel: 'L10h',
            primaryValue: `${out.l10Hours.toFixed(1)} hr`,
            secondaryLabel: 'L10mh',
            secondaryValue: `${out.l10mHours.toFixed(1)} hr`,
            tertiaryLabel: 's0',
            tertiaryValue: `${out.staticSafetyFactorS0.toFixed(2)}x`,
          },
          warningCount: out.validation.warnings.length,
          hasCriticalGuardrail: out.validation.warnings.some((w) => w.severity === 'critical'),
          autoSaved,
        };
      }

      if (domain === 'spring') {
        const out = nswc11SpringsModel.calculate(springInput);
        if (!out.validation.valid) return null;
        return {
          id,
          timestampIso: now,
          component: springInput.designation || springInput.springType,
          modelDomain: 'spring',
          modelVersion: nswc11SpringsModel.version,
          referenceId: SPRING_REFERENCE_IDS[springInput.springType],
          inputs: { ...springInput },
          outputs: {
            primaryLabel: 'λsp',
            primaryValue: `${out.failureRatePerMillionHours.toFixed(3)} /10⁶h`,
            secondaryLabel: 'MTTF',
            secondaryValue: `${Math.round(out.impliedMeanHours).toLocaleString()} hr`,
          },
          warningCount: out.validation.warnings.length,
          hasCriticalGuardrail: out.validation.warnings.some((w) => w.severity === 'critical'),
          autoSaved,
        };
      }

      if (domain === 'seal') {
        const out = nswc11SealsModel.calculate(sealInput);
        if (!out.validation.valid) return null;
        const refId =
          sealInput.sealCategory === 'mechanical'
            ? 'seals-mechanical'
            : sealInput.sealCategory === 'dynamic'
            ? 'seals-dynamic'
            : 'seals-static-gaskets';
        return {
          id,
          timestampIso: now,
          component: sealInput.designation || sealInput.sealCategory,
          modelDomain: 'seal',
          modelVersion: nswc11SealsModel.version,
          referenceId: refId,
          inputs: { ...sealInput },
          outputs: {
            primaryLabel: 'λse',
            primaryValue: `${out.failureRatePerMillionHours.toFixed(4)} /10⁶h`,
            secondaryLabel: 'PV',
            secondaryValue: `${Math.round(out.operatingPvPsiFpm).toLocaleString()} psi·fpm`,
          },
          warningCount: out.validation.warnings.length,
          hasCriticalGuardrail: out.validation.warnings.some((w) => w.severity === 'critical'),
          autoSaved,
        };
      }

      if (domain === 'fastener') {
        const out = nswc11FastenersModel.calculate(fastenerInput);
        if (!out.validation.valid) return null;
        return {
          id,
          timestampIso: now,
          component: fastenerInput.designation || fastenerInput.gradeId,
          modelDomain: 'fastener',
          modelVersion: nswc11FastenersModel.version,
          referenceId: nswc11FastenersModel.referenceId,
          inputs: { ...fastenerInput },
          outputs: {
            primaryLabel: 'λf',
            primaryValue: `${out.failureRatePerMillionHours.toFixed(4)} /10⁶h`,
            secondaryLabel: 'MTTF',
            secondaryValue: `${Math.round(out.impliedMeanHours).toLocaleString()} hr`,
          },
          warningCount: out.validation.warnings.length,
          hasCriticalGuardrail: out.validation.warnings.some((w) => w.severity === 'critical'),
          autoSaved,
        };
      }

      if (domain === 'shaft') {
        const out = nswc11ShaftsModel.calculate(shaftInput);
        if (!out.validation.valid) return null;
        return {
          id,
          timestampIso: now,
          component: shaftInput.designation || shaftInput.materialName || 'Shaft',
          modelDomain: 'shaft',
          modelVersion: nswc11ShaftsModel.version,
          referenceId: nswc11ShaftsModel.referenceId,
          inputs: { ...shaftInput },
          outputs: {
            primaryLabel: 'λsh',
            primaryValue: `${out.hourlyFailureRatePerMillionHr.toFixed(3)} /10⁶h`,
            secondaryLabel: 'MTTF',
            secondaryValue: `${Math.round(out.impliedMeanHours).toLocaleString()} hr`,
          },
          warningCount: out.validation.warnings.length,
          hasCriticalGuardrail: out.validation.warnings.some((w) => w.severity === 'critical'),
          autoSaved,
        };
      }

      const out = nswc11GearsModel.calculate(gearInput);
      if (!out.validation.valid) return null;
      return {
        id,
        timestampIso: now,
        component: gearInput.designation || gearInput.modelKind,
        modelDomain: 'gear',
        modelVersion: nswc11GearsModel.version,
        referenceId: gearInput.modelKind === 'spline' ? 'splines' : 'gears',
        inputs: { ...gearInput },
        outputs: {
          primaryLabel: gearInput.modelKind === 'spline' ? 'λgs' : 'λg',
          primaryValue: `${out.primaryFailureRate.toFixed(2)} ${
            gearInput.modelKind === 'spline' ? '/10⁶h' : '/10⁶rev'
          }`,
          secondaryLabel: 'Hourly',
          secondaryValue: `${out.hourlyFailureRatePerMillionHr.toFixed(2)} /10⁶h`,
        },
        warningCount: out.validation.warnings.length,
        hasCriticalGuardrail: out.validation.warnings.some((w) => w.severity === 'critical'),
        autoSaved,
      };
    },
    [isoInput, springInput, sealInput, gearInput, fastenerInput, shaftInput]
  );

  const handleManualSaveRun = useCallback(
    (domain: ActiveModelDomain) => {
      const entry = buildHistoryEntry(domain, false);
      if (!entry) return;
      setHistory((prev) => [entry, ...prev].slice(0, 150));
    },
    [buildHistoryEntry]
  );

  const handleSelectBearing = (bearing: BearingComponent) => {
    setSelectedBearingId(bearing.id);
    setIsoInput((prev) => ({
      ...prev,
      designation: bearing.designation,
      bearingKind: bearing.bearingKind,
      dynamicLoadRatingC_kN: bearing.dynamicLoadRatingC_kN,
      staticLoadRatingC0_kN: bearing.staticLoadRatingC0_kN,
      fatigueLoadLimitPu_kN: bearing.fatigueLoadLimitPu_kN,
      limitingSpeedRpm: bearing.limitingSpeedRpm,
      equivalentLoadP_kN: Number((bearing.dynamicLoadRatingC_kN * 0.17).toFixed(2)),
    }));
  };

  const handleLoadSpringFromCatalogue = (s: SpringComponent) => {
    const springType: SpringType =
      s.referenceModelId === 'springs-belleville-washer' ? 'belleville-washer' : 'compression';
    setSpringInput((prev) => ({
      ...prev,
      designation: s.designation,
      springType,
      materialName: s.material,
      modulusRigidityPsi: s.modulusRigidityPsi ?? prev.modulusRigidityPsi,
      modulusElasticityPsi: s.modulusElasticityPsi ?? prev.modulusElasticityPsi,
      tensileStrengthPsi: s.tensileStrengthPsi,
      wireDiameterIn: s.wireDiameterIn ?? prev.wireDiameterIn,
      meanCoilDiameterIn: s.meanCoilDiameterIn ?? prev.meanCoilDiameterIn,
      activeCoilsNa: s.activeCoilsNa ?? prev.activeCoilsNa,
      odIn: s.odIn ?? prev.odIn,
      idIn: s.idIn ?? prev.idIn,
      thicknessIn: s.thicknessIn ?? prev.thicknessIn,
      deflectionIn: s.deflectionIn,
      cycleRateCpm: s.cycleRateCpm,
    }));
    setActiveDomain('spring');
    setActiveTab('calculator');
  };

  const handleLoadSealFromCatalogue = (s: SealComponent) => {
    const sealCategory: SealCategory =
      s.referenceModelId === 'seals-mechanical' ? 'mechanical' : 'static-circular';
    setSealInput((prev) => ({
      ...prev,
      designation: s.designation,
      sealCategory,
      ratedTempF: s.ratedTempF,
      sealInnerDiameterIn: s.innerDiameterIn ?? s.shaftDiameterIn ?? prev.sealInnerDiameterIn,
      pressureDiffPsi: s.pressureDiffPsi,
      surfaceFinishMicroIn: s.surfaceFinishMicroIn,
      allowableLeakageIn3Min: s.allowableLeakageIn3Min ?? prev.allowableLeakageIn3Min,
      unbalanceFactorK: s.balanceFactorK ?? 0.4,
      pvLimitPsiFpm: s.pvLimitPsiFpm,
    }));
    setActiveDomain('seal');
    setActiveTab('calculator');
  };

  const handleLoadGearFromCatalogue = (g: GearComponent) => {
    setGearInput((prev) => ({
      ...prev,
      designation: g.designation,
      modelKind: 'gear',
      designSpeedRpm: g.designSpeedRpm,
      operatingSpeedRpm: Math.round(g.designSpeedRpm * 0.8),
      designLoadLbs: g.designLoadLbs,
      operatingLoadLbs: Math.round(g.designLoadLbs * 0.6),
      misalignmentDeg: g.misalignmentDeg,
      agmaServiceFactorCGV: g.agmaServiceFactor,
    }));
    setActiveDomain('gear');
    setActiveTab('calculator');
  };

  const handleLoadFastenerFromCatalogue = (f: FastenerComponent) => {
    setFastenerInput((prev) => ({
      ...prev,
      designation: f.designation,
      gradeId: f.gradeId,
      majorDiameterIn: mmToIn(f.diameterMm),
      threadsPerInch: pitchMmToTpi(f.pitchMm),
      effectiveLengthIn: mmToIn(f.lengthMm),
      appliedTorqueInLb: nmToInLbf(f.torqueNm),
      torqueCoefficientC: f.torqueCoeffC,
      operatingTempF: f.operatingTempF,
      ultimateStrengthKpsi: f.ultimateStrengthKpsi,
      loadType: f.loadType,
      impactCategory: f.impactCategory,
      vibrationMode: f.vibrationMode,
      threadProcess: f.threadProcess,
      useTableStandardSize: true,
    }));
    setActiveDomain('fastener');
    setActiveTab('calculator');
  };

  const handleLoadShaftFromCatalogue = (s: ShaftComponent) => {
    setShaftInput((prev) => ({
      ...prev,
      designation: s.designation,
      materialName: s.materialName,
      surfaceFinish: s.surfaceFinish,
      applicationKind: s.applicationKind,
      tensileStrengthKpsi: s.tensileStrengthKpsi,
      modulusElasticityMpsi: s.modulusElasticityMpsi,
      designCycles: s.designCycles,
      transmittedHp: kwToHp(s.powerKw),
      rpm: s.rpm,
      radialLoadLb: nToLbf(s.radialLoadN),
      allowableDeflectionIn: mmToIn(s.allowableDeflectionMm),
      primaryLengthIn: mmToIn(s.primaryLengthMm),
      smallDiameterIn: mmToIn(s.smallDiameterMm),
      shoulderLengthIn: mmToIn(s.shoulderLengthMm),
      largeDiameterIn: mmToIn(s.largeDiameterMm),
      filletRadiusIn: mmToIn(s.filletRadiusMm),
      operatingTempF: s.operatingTempF,
      hasGrooves: false,
    }));
    setActiveDomain('shaft');
    setActiveTab('calculator');
  };

  const handleLoadBenchmark = (
    domain: ActiveModelDomain,
    input: AnyModelInput,
    bearingId?: string
  ) => {
    setActiveDomain(domain);
    if (domain === 'bearing') {
      if (bearingId) setSelectedBearingId(bearingId);
      setIsoInput(input as Iso281Input);
    } else if (domain === 'spring') {
      setSpringInput(input as Nswc11SpringInput);
    } else if (domain === 'seal') {
      setSealInput(input as Nswc11SealInput);
    } else if (domain === 'fastener') {
      setFastenerInput(input as Nswc11FastenerInput);
    } else if (domain === 'shaft') {
      setShaftInput(input as Nswc11ShaftInput);
    } else {
      setGearInput(input as Nswc11GearInput);
    }
    setActiveTab('calculator');
  };

  const handleReloadHistory = (entry: HistoryEntry) => {
    setActiveDomain(entry.modelDomain);
    if (entry.modelDomain === 'bearing') {
      const bInput = entry.inputs as Iso281Input;
      const match = catalog.bearings.find((b) => b.designation === bInput.designation);
      if (match) setSelectedBearingId(match.id);
      setIsoInput({ ...bInput });
    } else if (entry.modelDomain === 'spring') {
      setSpringInput({ ...(entry.inputs as Nswc11SpringInput) });
    } else if (entry.modelDomain === 'seal') {
      setSealInput({ ...(entry.inputs as Nswc11SealInput) });
    } else if (entry.modelDomain === 'fastener') {
      setFastenerInput({ ...(entry.inputs as Nswc11FastenerInput) });
    } else if (entry.modelDomain === 'shaft') {
      setShaftInput({ ...(entry.inputs as Nswc11ShaftInput) });
    } else {
      setGearInput({ ...(entry.inputs as Nswc11GearInput) });
    }
    setActiveTab('calculator');
  };

  const handleImportEntries = (imported: HistoryEntry[]) => {
    setHistory((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const merged = [...imported.filter((e) => !existingIds.has(e.id)), ...prev];
      return merged.slice(0, 200);
    });
  };

  const activeReferences = useMemo(() => {
    const bearingRef = references.find((r) => r.id === iso281Model.referenceId) ?? null;
    const springRef =
      references.find((r) => r.id === SPRING_REFERENCE_IDS[springInput.springType]) ?? null;
    const sealRefId =
      sealInput.sealCategory === 'mechanical'
        ? 'seals-mechanical'
        : sealInput.sealCategory === 'dynamic'
        ? 'seals-dynamic'
        : 'seals-static-gaskets';
    const sealRef = references.find((r) => r.id === sealRefId) ?? null;
    const gearRef =
      references.find((r) => r.id === (gearInput.modelKind === 'spline' ? 'splines' : 'gears')) ??
      null;
    const fastenerRef = references.find((r) => r.id === nswc11FastenersModel.referenceId) ?? null;
    const shaftRef = references.find((r) => r.id === nswc11ShaftsModel.referenceId) ?? null;
    return { bearingRef, springRef, sealRef, gearRef, fastenerRef, shaftRef };
  }, [springInput.springType, sealInput.sealCategory, gearInput.modelKind]);

  const activeModelVersion =
    activeDomain === 'bearing'
      ? iso281Model.version
      : activeDomain === 'spring'
      ? nswc11SpringsModel.version
      : activeDomain === 'seal'
      ? nswc11SealsModel.version
      : activeDomain === 'fastener'
      ? nswc11FastenersModel.version
      : activeDomain === 'shaft'
      ? nswc11ShaftsModel.version
      : nswc11GearsModel.version;

  const printData: PrintReportData = useMemo(() => {
    const isSi = unitSystem === 'si';

    if (activeDomain === 'bearing') {
      const out = iso281Model.calculate(isoInput);
      const loadUnit = isSi ? 'kN' : 'lbf';
      const fmtKn = (kn: number) =>
        isSi ? `${roundClean(kn, 3)}` : `${Math.round(nToLbf(kn * 1000)).toLocaleString()}`;
      return {
        moduleTitle: 'ISO 281:2007 Rolling Bearing Fatigue Life Module',
        modelVersion: iso281Model.version,
        componentName: isoInput.designation ?? 'Custom Bearing',
        componentSpecs: [
          {
            parameter: 'Bearing Geometry',
            symbol: 'p',
            value: isoInput.bearingKind === 'ball' ? 'Ball (p=3)' : 'Roller (p=10/3)',
            unit: '',
          },
          { parameter: 'Dynamic Rating', symbol: 'C', value: fmtKn(isoInput.dynamicLoadRatingC_kN), unit: loadUnit },
          { parameter: 'Static Rating', symbol: 'C₀', value: fmtKn(isoInput.staticLoadRatingC0_kN), unit: loadUnit },
          { parameter: 'Fatigue Limit', symbol: 'Pᵤ', value: fmtKn(isoInput.fatigueLoadLimitPu_kN), unit: loadUnit },
          { parameter: 'Limiting Speed', symbol: 'n(lim)', value: `${isoInput.limitingSpeedRpm.toLocaleString()}`, unit: 'RPM' },
        ],
        inputs: [
          { parameter: 'Equivalent Load', symbol: 'P', value: fmtKn(isoInput.equivalentLoadP_kN), unit: loadUnit },
          { parameter: 'Operating Speed', symbol: 'n', value: `${isoInput.rpm.toLocaleString()}`, unit: 'RPM' },
          { parameter: 'Target Reliability', symbol: 'R', value: `${isoInput.reliabilityPercent}`, unit: '%' },
          { parameter: 'Viscosity Ratio', symbol: 'κ', value: `${isoInput.lubricationKappa}`, unit: 'ν/ν₁' },
          { parameter: 'Contamination Factor', symbol: 'eC', value: `${isoInput.contaminationEc}`, unit: '—' },
        ],
        outputs: [
          { parameter: 'Basic L₁₀', symbol: 'L₁₀', value: out.l10MillionRev.toFixed(2), unit: 'M rev' },
          { parameter: 'Basic L₁₀ₕ', symbol: 'L₁₀ₕ', value: out.l10Hours.toFixed(1), unit: 'hours' },
          { parameter: 'Modified Lnmh', symbol: 'Lnmh', value: out.l10mHours.toFixed(1), unit: 'hours' },
          { parameter: 'Static Safety', symbol: 's₀', value: `${out.staticSafetyFactorS0.toFixed(2)}×`, unit: 'C₀/P₀' },
        ],
        traceSteps: out.traceSteps,
        assumptions: iso281Model.assumptions,
        validation: out.validation,
        reference: activeReferences.bearingRef,
      };
    }

    if (activeDomain === 'spring') {
      const out = nswc11SpringsModel.calculate(springInput);
      const lenUnit = isSi ? 'mm' : 'in';
      const fmtLen = (inches: number) =>
        isSi ? `${roundClean(inToMm(inches), 2)}` : `${roundClean(inches, 4)}`;
      return {
        moduleTitle: 'NSWC-11 Chapter 4 Mechanical Springs Predictor',
        modelVersion: nswc11SpringsModel.version,
        componentName: springInput.designation ?? springInput.springType,
        componentSpecs: [
          { parameter: 'Spring Geometry', symbol: 'Type', value: springInput.springType, unit: '' },
          { parameter: 'Material', symbol: 'Mat', value: springInput.materialName ?? 'Custom', unit: '' },
          {
            parameter: 'Tensile Strength',
            symbol: 'Ts',
            value: isSi
              ? `${roundClean(psiToMpa(springInput.tensileStrengthPsi), 1)}`
              : springInput.tensileStrengthPsi.toLocaleString(),
            unit: isSi ? 'MPa' : 'psi',
          },
          { parameter: 'Base Failure Rate', symbol: 'λsp,B', value: `${out.baseFailureRateLambdaB}`, unit: '/10⁶ hr' },
        ],
        inputs: [
          {
            parameter: 'Wire / Thickness',
            symbol: 'Dw / t',
            value: `${fmtLen(springInput.wireDiameterIn)} / ${fmtLen(springInput.thicknessIn)}`,
            unit: lenUnit,
          },
          {
            parameter: 'Coil / OD',
            symbol: 'Dc / OD',
            value: `${fmtLen(springInput.meanCoilDiameterIn)} / ${fmtLen(springInput.odIn)}`,
            unit: lenUnit,
          },
          { parameter: 'Deflection', symbol: 'δ / f', value: fmtLen(springInput.deflectionIn), unit: lenUnit },
          { parameter: 'Cycle Rate', symbol: 'CR', value: `${springInput.cycleRateCpm}`, unit: 'cpm' },
          { parameter: 'Env / QC Factors', symbol: 'Cr, Cm', value: `${springInput.corrosiveFactorCR}, ${springInput.manufacturingFactorCM}`, unit: '—' },
        ],
        outputs: [
          { parameter: 'Base Rate λsp,B', symbol: 'λsp,B', value: out.baseFailureRateLambdaB.toFixed(1), unit: '/10⁶ hr' },
          { parameter: 'Predicted λsp', symbol: 'λsp', value: out.failureRatePerMillionHours.toFixed(4), unit: '/10⁶ hr' },
          { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
          { parameter: 'Cycle Factor', symbol: 'Ccs', value: out.factors.CCS.toFixed(3), unit: '×' },
        ],
        traceSteps: out.traceSteps,
        assumptions: nswc11SpringsModel.assumptions,
        validation: out.validation,
        reference: activeReferences.springRef,
      };
    }

    if (activeDomain === 'seal') {
      const out = nswc11SealsModel.calculate(sealInput);
      const tempUnit = isSi ? '°C' : '°F';
      const fmtTemp = (tempF: number) => `${roundClean(isSi ? fToC(tempF) : tempF, 1)}`;
      return {
        moduleTitle: 'NSWC-11 Chapter 3 Seals & Gaskets Predictor',
        modelVersion: nswc11SealsModel.version,
        componentName: sealInput.designation ?? sealInput.sealCategory,
        componentSpecs: [
          { parameter: 'Seal Category', symbol: 'Type', value: sealInput.sealCategory, unit: '' },
          { parameter: 'Rated Temp', symbol: 'Tr', value: fmtTemp(sealInput.ratedTempF), unit: tempUnit },
          {
            parameter: 'Seal Diameter',
            symbol: 'Dsl / d',
            value: isSi
              ? `${roundClean(inToMm(sealInput.sealInnerDiameterIn), 2)}`
              : `${roundClean(sealInput.sealInnerDiameterIn, 3)}`,
            unit: isSi ? 'mm' : 'in',
          },
          { parameter: 'Base Failure Rate', symbol: 'λse,B', value: `${out.baseFailureRateLambdaB}`, unit: '/10⁶ hr' },
        ],
        inputs: [
          {
            parameter: 'Pressure Diff',
            symbol: 'ΔP',
            value: isSi
              ? `${roundClean(psiToMpa(sealInput.pressureDiffPsi), 2)}`
              : `${roundClean(sealInput.pressureDiffPsi, 1)}`,
            unit: isSi ? 'MPa' : 'psi',
          },
          {
            parameter: 'Allowable Leak',
            symbol: 'Qf',
            value: isSi
              ? `${roundClean(in3MinToMlMin(sealInput.allowableLeakageIn3Min), 2)}`
              : `${roundClean(sealInput.allowableLeakageIn3Min, 3)}`,
            unit: isSi ? 'mL/min' : 'in³/min',
          },
          {
            parameter: 'Surface Finish',
            symbol: 'f',
            value: isSi
              ? `${roundClean(microInToMicroM(sealInput.surfaceFinishMicroIn), 3)}`
              : `${roundClean(sealInput.surfaceFinishMicroIn, 1)}`,
            unit: isSi ? 'µm Ra' : 'µin RMS',
          },
          { parameter: 'Operating Temp', symbol: 'To', value: fmtTemp(sealInput.operatingTempF), unit: tempUnit },
          {
            parameter: 'Filter / Flow',
            symbol: 'Co / FR',
            value: isSi
              ? `${sealInput.filterSizeMicrons}µm / ${roundClean(gpmToLpm(sealInput.flowRateGpm), 2)}`
              : `${sealInput.filterSizeMicrons}µm / ${roundClean(sealInput.flowRateGpm, 2)}`,
            unit: isSi ? 'L/min' : 'GPM',
          },
        ],
        outputs: [
          { parameter: 'Base Rate λse,B', symbol: 'λse,B', value: out.baseFailureRateLambdaB.toFixed(1), unit: '/10⁶ hr' },
          { parameter: 'Predicted λse', symbol: 'λse', value: out.failureRatePerMillionHours.toFixed(4), unit: '/10⁶ hr' },
          { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
          {
            parameter: 'Operating PV',
            symbol: 'PV',
            value: isSi
              ? roundClean(pvImpToSi(out.operatingPvPsiFpm), 3).toString()
              : Math.round(out.operatingPvPsiFpm).toLocaleString(),
            unit: isSi ? 'MPa·m/s' : 'psi·fpm',
          },
        ],
        traceSteps: out.traceSteps,
        assumptions: nswc11SealsModel.assumptions,
        validation: out.validation,
        reference: activeReferences.sealRef,
      };
    }

    if (activeDomain === 'fastener') {
      const out = nswc11FastenersModel.calculate(fastenerInput);
      return {
        moduleTitle: 'NSWC-11 Chapter 16 Threaded Fasteners Predictor',
        modelVersion: nswc11FastenersModel.version,
        componentName: fastenerInput.designation ?? fastenerInput.gradeId,
        componentSpecs: [
          { parameter: 'Grade / Class', symbol: 'Grade', value: fastenerInput.gradeId, unit: '' },
          {
            parameter: 'Major Diameter',
            symbol: 'd',
            value: isSi
              ? `${roundClean(inToMm(fastenerInput.majorDiameterIn), 2)}`
              : `${roundClean(fastenerInput.majorDiameterIn, 4)}`,
            unit: isSi ? 'mm' : 'in',
          },
          {
            parameter: 'Ult. Strength',
            symbol: 'UTS',
            value: isSi
              ? `${roundClean(psiToMpa(fastenerInput.ultimateStrengthKpsi * 1000), 1)}`
              : `${roundClean(fastenerInput.ultimateStrengthKpsi, 1)}`,
            unit: isSi ? 'MPa' : 'kpsi',
          },
          { parameter: 'Base Failure Rate', symbol: 'λfb', value: out.baseFailureRateLambdaB.toFixed(3), unit: '/10⁶ hr' },
        ],
        inputs: [
          { parameter: 'Load Application', symbol: 'CL', value: `${fastenerInput.loadType} (${out.factors.CL.toFixed(2)}×)`, unit: '' },
          {
            parameter: 'Assembly Torque',
            symbol: 'T',
            value: isSi
              ? `${roundClean(inLbfToNm(fastenerInput.appliedTorqueInLb), 2)}`
              : `${roundClean(fastenerInput.appliedTorqueInLb, 1)}`,
            unit: isSi ? 'N·m' : 'in·lb',
          },
          {
            parameter: 'Operating Temp',
            symbol: 'To',
            value: `${roundClean(isSi ? fToC(fastenerInput.operatingTempF) : fastenerInput.operatingTempF, 1)}`,
            unit: isSi ? '°C' : '°F',
          },
          { parameter: 'Shock / Vib Factor', symbol: 'CI', value: out.factors.CI.toFixed(2), unit: '×' },
          { parameter: 'Thread Correction', symbol: 'CK', value: `${out.factors.CK.toFixed(1)} (${fastenerInput.threadProcess})`, unit: '×' },
        ],
        outputs: [
          { parameter: 'Base Rate λfb', symbol: 'λfb', value: out.baseFailureRateLambdaB.toFixed(3), unit: '/10⁶ hr' },
          { parameter: 'Predicted λf', symbol: 'λf', value: out.failureRatePerMillionHours.toFixed(4), unit: '/10⁶ hr' },
          { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
          { parameter: 'Proof Util.', symbol: 'σ/Proof', value: `${out.proofUtilizationPercent.toFixed(0)}%`, unit: '' },
        ],
        traceSteps: out.traceSteps,
        assumptions: nswc11FastenersModel.assumptions,
        validation: out.validation,
        reference: activeReferences.fastenerRef,
      };
    }

    if (activeDomain === 'shaft') {
      const out = nswc11ShaftsModel.calculate(shaftInput);
      const lenUnit = isSi ? 'mm' : 'in';
      const fmtLen = (inches: number) =>
        isSi ? `${roundClean(inToMm(inches), 2)}` : `${roundClean(inches, 4)}`;
      return {
        moduleTitle: 'NSWC-11 Chapter 20 Mechanical Shafts Predictor',
        modelVersion: nswc11ShaftsModel.version,
        componentName: shaftInput.designation ?? shaftInput.materialName ?? 'Shaft',
        componentSpecs: [
          { parameter: 'Material', symbol: 'Mat', value: shaftInput.materialName ?? 'Custom', unit: '' },
          { parameter: 'Surface Finish', symbol: 'Cf', value: `${shaftInput.surfaceFinish} (${out.factors.Cf.toFixed(3)}×)`, unit: '' },
          {
            parameter: 'Small / Shoulder Dia',
            symbol: 'd / D',
            value: `${fmtLen(shaftInput.smallDiameterIn)} / ${fmtLen(shaftInput.largeDiameterIn)}`,
            unit: lenUnit,
          },
          { parameter: 'Base Cycle Rate', symbol: 'λsh,B', value: out.baseFailureRatePerMillionCycles.toExponential(2), unit: '/10⁶ cyc' },
        ],
        inputs: [
          {
            parameter: 'Transmitted Power',
            symbol: 'P / n',
            value: isSi
              ? `${roundClean(hpToKw(shaftInput.transmittedHp), 2)} kW`
              : `${roundClean(shaftInput.transmittedHp, 2)} HP`,
            unit: `@ ${shaftInput.rpm} RPM`,
          },
          {
            parameter: 'Radial Unbalance',
            symbol: 'F',
            value: isSi
              ? `${roundClean(lbfToN(shaftInput.radialLoadLb), 1)}`
              : `${roundClean(shaftInput.radialLoadLb, 1)}`,
            unit: isSi ? 'N' : 'lb',
          },
          { parameter: 'Fillet Radius', symbol: 'r', value: fmtLen(shaftInput.filletRadiusIn), unit: lenUnit },
          { parameter: 'Allowable Defl.', symbol: 'b', value: fmtLen(shaftInput.allowableDeflectionIn), unit: lenUnit },
          {
            parameter: 'Operating Temp',
            symbol: 'Tat',
            value: `${roundClean(isSi ? fToC(shaftInput.operatingTempF) : shaftInput.operatingTempF, 1)}`,
            unit: isSi ? '°C' : '°F',
          },
        ],
        outputs: [
          { parameter: 'Cyclic Rate λsh', symbol: 'λsh', value: out.failureRatePerMillionCycles.toExponential(2), unit: '/10⁶ cyc' },
          { parameter: 'Hourly Rate λhr', symbol: 'λhr', value: out.hourlyFailureRatePerMillionHr.toFixed(3), unit: '/10⁶ hr' },
          { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
          {
            parameter: 'Shear Stress Ss',
            symbol: 'Ss',
            value: isSi
              ? `${roundClean(psiToMpa(out.torsionalShearStressPsi), 2)}`
              : Math.round(out.torsionalShearStressPsi).toLocaleString(),
            unit: isSi ? 'MPa' : 'psi',
          },
        ],
        traceSteps: out.traceSteps,
        assumptions: nswc11ShaftsModel.assumptions,
        validation: out.validation,
        reference: activeReferences.shaftRef,
      };
    }

    const out = nswc11GearsModel.calculate(gearInput);
    const gearLoadUnit = isSi ? 'N' : 'lbs';
    const fmtGearLoad = (lbs: number) =>
      isSi ? `${roundClean(lbfToN(lbs), 1)}` : `${roundClean(lbs, 1)}`;
    return {
      moduleTitle: 'NSWC-11 Chapter 8 Gears & Splines Predictor',
      modelVersion: nswc11GearsModel.version,
      componentName: gearInput.designation ?? gearInput.modelKind,
      componentSpecs: [
        { parameter: 'Model Kind', symbol: 'Kind', value: gearInput.modelKind, unit: '' },
        { parameter: 'Design Speed', symbol: 'Vd', value: `${gearInput.designSpeedRpm}`, unit: 'RPM' },
        { parameter: 'Design Load', symbol: 'Ld', value: fmtGearLoad(gearInput.designLoadLbs), unit: gearLoadUnit },
        { parameter: 'AGMA Service', symbol: 'Cgv', value: `${gearInput.agmaServiceFactorCGV}`, unit: '—' },
      ],
      inputs: [
        { parameter: 'Operating Speed', symbol: 'Vo', value: `${gearInput.operatingSpeedRpm}`, unit: 'RPM' },
        { parameter: 'Operating Load', symbol: 'Lo', value: fmtGearLoad(gearInput.operatingLoadLbs), unit: gearLoadUnit },
        { parameter: 'Misalignment', symbol: 'Ae', value: `${gearInput.misalignmentDeg.toFixed(3)}`, unit: 'deg' },
        {
          parameter: 'Operating Temp',
          symbol: 'Tat',
          value: `${roundClean(isSi ? fToC(gearInput.operatingTempF) : gearInput.operatingTempF, 1)}`,
          unit: isSi ? '°C' : '°F',
        },
        {
          parameter: 'Viscosity Ratio',
          symbol: 'νo/νl',
          value: `${(gearInput.specViscosityLbMinIn2 / gearInput.usedViscosityLbMinIn2).toFixed(2)}`,
          unit: '—',
        },
      ],
      outputs: [
        { parameter: 'Base Rate λB', symbol: 'λB', value: out.baseFailureRateLambdaB.toFixed(2), unit: out.primaryUnit },
        { parameter: 'Predicted λ', symbol: 'λ', value: out.primaryFailureRate.toFixed(2), unit: out.primaryUnit },
        { parameter: 'Hourly Rate', symbol: 'λhr', value: out.hourlyFailureRatePerMillionHr.toFixed(2), unit: '/10⁶ hr' },
        { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
      ],
      traceSteps: out.traceSteps,
      assumptions: nswc11GearsModel.assumptions,
      validation: out.validation,
      reference: activeReferences.gearRef,
    };
  }, [activeDomain, isoInput, springInput, sealInput, gearInput, fastenerInput, shaftInput, activeReferences, unitSystem]);

  const handleResetActiveDomain = useCallback(() => {
    if (activeDomain === 'bearing') {
      setSelectedBearingId(defaultBearing.id);
      setIsoInput(bearingToDefaultInput(defaultBearing));
    } else if (activeDomain === 'spring') {
      setSpringInput(DEFAULT_SPRING_INPUT);
    } else if (activeDomain === 'seal') {
      setSealInput(DEFAULT_SEAL_INPUT);
    } else if (activeDomain === 'gear') {
      setGearInput(DEFAULT_GEAR_INPUT);
    } else if (activeDomain === 'fastener') {
      setFastenerInput(DEFAULT_FASTENER_INPUT);
    } else {
      setShaftInput(DEFAULT_SHAFT_INPUT);
    }
  }, [activeDomain, defaultBearing]);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#F4F5F7] text-[#0F172A] flex flex-col lg:flex-row print-shell-reset">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="print-shell-reset flex-1 min-w-0 flex flex-col lg:h-full lg:overflow-hidden">
        <Header
          activeTab={activeTab}
          activeDomain={activeDomain}
          modelVersion={activeModelVersion}
          unitSystem={unitSystem}
          historyCount={history.length}
          onOpenMobile={() => setMobileOpen(true)}
          onSelectDomain={(domain) => {
            setActiveDomain(domain);
            setActiveTab('calculator');
          }}
          onChangeUnitSystem={setUnitSystem}
          onOpenHistoryDrawer={() => setHistoryDrawerOpen(true)}
          onPrint={() => {
            setActiveTab('calculator');
            setTimeout(() => window.print(), 60);
          }}
        />

        {activeTab === 'calculator' ? (
          <main className="print-scroll-reset flex-1 min-h-0 lg:overflow-hidden">
            <PrintReportHeader data={printData} />

            {activeDomain === 'bearing' && (
              <CalculatorView
                bearings={catalog.bearings}
                selectedBearingId={selectedBearingId}
                input={isoInput}
                reference={activeReferences.bearingRef}
                unitSystem={unitSystem}
                onSelectBearing={handleSelectBearing}
                onChangeInput={setIsoInput}
                onBrowseCatalogue={() => setQuickCatalogueOpen(true)}
                onReset={handleResetActiveDomain}
                onSaveRun={() => handleManualSaveRun('bearing')}
              />
            )}

            {activeDomain === 'spring' && (
              <SpringCalculatorPanel
                springs={catalog.springs}
                input={springInput}
                reference={activeReferences.springRef}
                unitSystem={unitSystem}
                onChangeInput={setSpringInput}
                onBrowseCatalogue={() => setQuickCatalogueOpen(true)}
                onReset={handleResetActiveDomain}
                onSaveRun={() => handleManualSaveRun('spring')}
              />
            )}

            {activeDomain === 'seal' && (
              <SealCalculatorPanel
                seals={catalog.seals}
                input={sealInput}
                reference={activeReferences.sealRef}
                unitSystem={unitSystem}
                onChangeInput={setSealInput}
                onBrowseCatalogue={() => setQuickCatalogueOpen(true)}
                onReset={handleResetActiveDomain}
                onSaveRun={() => handleManualSaveRun('seal')}
              />
            )}

            {activeDomain === 'gear' && (
              <GearCalculatorPanel
                gears={catalog.gears}
                input={gearInput}
                reference={activeReferences.gearRef}
                unitSystem={unitSystem}
                onChangeInput={setGearInput}
                onBrowseCatalogue={() => setQuickCatalogueOpen(true)}
                onReset={handleResetActiveDomain}
                onSaveRun={() => handleManualSaveRun('gear')}
              />
            )}

            {activeDomain === 'fastener' && (
              <FastenerCalculatorPanel
                fasteners={catalog.fasteners}
                input={fastenerInput}
                reference={activeReferences.fastenerRef}
                unitSystem={unitSystem}
                onChangeInput={setFastenerInput}
                onBrowseCatalogue={() => setQuickCatalogueOpen(true)}
                onReset={handleResetActiveDomain}
                onSaveRun={() => handleManualSaveRun('fastener')}
              />
            )}

            {activeDomain === 'shaft' && (
              <ShaftCalculatorPanel
                shafts={catalog.shafts}
                input={shaftInput}
                reference={activeReferences.shaftRef}
                unitSystem={unitSystem}
                onChangeInput={setShaftInput}
                onBrowseCatalogue={() => setQuickCatalogueOpen(true)}
                onReset={handleResetActiveDomain}
                onSaveRun={() => handleManualSaveRun('shaft')}
              />
            )}

            <PrintReportFooter data={printData} />
          </main>
        ) : (
          <main className="print-scroll-reset flex-1 min-h-0 overflow-y-auto p-6">
            <div className="max-w-[1440px] w-full mx-auto">
              {activeTab === 'catalogue' && (
                <CatalogueView
                  catalog={catalog}
                  onLoadBearing={(b) => {
                    handleSelectBearing(b);
                    setActiveDomain('bearing');
                    setActiveTab('calculator');
                  }}
                  onLoadSpring={handleLoadSpringFromCatalogue}
                  onLoadSeal={handleLoadSealFromCatalogue}
                  onLoadGear={handleLoadGearFromCatalogue}
                  onLoadFastener={handleLoadFastenerFromCatalogue}
                  onLoadShaft={handleLoadShaftFromCatalogue}
                  onOpenReference={(refId) => {
                    setHighlightedRefId(refId);
                    setActiveTab('references');
                  }}
                />
              )}

              {activeTab === 'references' && (
                <ReferenceLibraryView references={references} highlightedId={highlightedRefId} />
              )}

              {activeTab === 'benchmarks' && <BenchmarksView onLoadBenchmark={handleLoadBenchmark} />}
            </div>
          </main>
        )}
      </div>

      <HistoryDrawer
        open={historyDrawerOpen}
        onClose={() => setHistoryDrawerOpen(false)}
        entries={history}
        onReloadEntry={handleReloadHistory}
        onDeleteEntry={(id) => setHistory((prev) => prev.filter((e) => e.id !== id))}
        onClearAll={() => setHistory([])}
        onImportEntries={handleImportEntries}
      />

      <QuickCatalogueDrawer
        open={quickCatalogueOpen}
        onClose={() => setQuickCatalogueOpen(false)}
        activeDomain={activeDomain}
        catalog={catalog}
        onLoadBearing={(b) => {
          handleSelectBearing(b);
          setActiveDomain('bearing');
          setActiveTab('calculator');
        }}
        onLoadSpring={handleLoadSpringFromCatalogue}
        onLoadSeal={handleLoadSealFromCatalogue}
        onLoadGear={handleLoadGearFromCatalogue}
        onLoadFastener={handleLoadFastenerFromCatalogue}
        onLoadShaft={handleLoadShaftFromCatalogue}
      />
    </div>
  );
}

export default App;
