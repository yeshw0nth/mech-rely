import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Printer, WifiOff } from 'lucide-react';
import componentsData from './data/components.json';
import referencesData from './data/references.json';
import { BenchmarksView } from './components/BenchmarksView';
import { CalculatorView } from './components/CalculatorView';
import { CatalogueView } from './components/CatalogueView';
import { HistoryView } from './components/HistoryView';
import {
  PrintReportFooter,
  PrintReportHeader,
  type PrintReportData,
} from './components/PrintReport';
import { ReferenceLibraryView } from './components/ReferenceLibraryView';
import { Sidebar } from './components/Sidebar';
import { GearCalculatorPanel } from './components/panels/GearCalculatorPanel';
import { SealCalculatorPanel } from './components/panels/SealCalculatorPanel';
import { SpringCalculatorPanel } from './components/panels/SpringCalculatorPanel';
import { iso281Model, type Iso281Input } from './lib/models/iso281';
import { nswc11GearsModel, type Nswc11GearInput } from './lib/models/nswc11_gears';
import {
  nswc11SealsModel,
  type Nswc11SealInput,
  type SealCategory,
} from './lib/models/nswc11_seals';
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
  GearComponent,
  HistoryEntry,
  NavTab,
  ReferenceModelEntry,
  SealComponent,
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

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  calculator: {
    title: 'Reliability Engineering Calculator',
    subtitle: 'ISO 281:2007 Bearings + NSWC-11 Springs, Seals & Gears with Glass-Box Trace',
  },
  catalogue: {
    title: 'Mechanical Component Catalogue',
    subtitle: 'Pre-loaded SKF Explorer bearings & NSWC-11 reference springs, seals, and gears',
  },
  references: {
    title: 'NSWC-11 & ISO Reference Library',
    subtitle: 'Verified mathematical specifications, assumptions, limits, and [VERIFY] audit flags',
  },
  benchmarks: {
    title: 'Verification Benchmarks',
    subtitle: '5 live textbook & NSWC-11 parity audits executed against TypeScript kernels',
  },
  history: {
    title: 'Offline Calculation History',
    subtitle: 'Auto-saved browser localStorage runs with Re-load, Delete & JSON Export/Import',
  },
};

export function App() {
  const defaultBearing =
    catalog.bearings.find((b) => b.id === 'skf-6206') ?? catalog.bearings[0];

  const [activeTab, setActiveTab] = useState<NavTab>('calculator');
  const [activeDomain, setActiveDomain] = useState<ActiveModelDomain>('bearing');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedBearingId, setSelectedBearingId] = useState<string>(defaultBearing.id);
  const [highlightedRefId, setHighlightedRefId] = useState<string | null>(null);

  const [isoInput, setIsoInput] = useState<Iso281Input>(() =>
    bearingToDefaultInput(defaultBearing)
  );
  const [springInput, setSpringInput] = useState<Nswc11SpringInput>(DEFAULT_SPRING_INPUT);
  const [sealInput, setSealInput] = useState<Nswc11SealInput>(DEFAULT_SEAL_INPUT);
  const [gearInput, setGearInput] = useState<Nswc11GearInput>(DEFAULT_GEAR_INPUT);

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
            primaryLabel: 'λ_SP',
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
            primaryLabel: 'λ_SE',
            primaryValue: `${out.failureRatePerMillionHours.toFixed(4)} /10⁶h`,
            secondaryLabel: 'PV',
            secondaryValue: `${Math.round(out.operatingPvPsiFpm).toLocaleString()}`,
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
          primaryLabel: gearInput.modelKind === 'spline' ? 'λ_GS' : 'λ_G',
          primaryValue: `${out.primaryFailureRate.toFixed(2)} ${
            gearInput.modelKind === 'spline' ? '/10⁶rev' : '/10⁶h'
          }`,
          secondaryLabel: 'Hourly',
          secondaryValue: `${out.hourlyFailureRatePerMillionHr.toFixed(2)} /10⁶h`,
        },
        warningCount: out.validation.warnings.length,
        hasCriticalGuardrail: out.validation.warnings.some((w) => w.severity === 'critical'),
        autoSaved,
      };
    },
    [isoInput, springInput, sealInput, gearInput]
  );

  const lastSignatureRef = useRef<string>('');

  // Auto-save every settled valid calculation (debounced 750ms, deduplicated)
  useEffect(() => {
    if (activeTab !== 'calculator') return;
    const signature = JSON.stringify({
      activeDomain,
      input:
        activeDomain === 'bearing'
          ? isoInput
          : activeDomain === 'spring'
          ? springInput
          : activeDomain === 'seal'
          ? sealInput
          : gearInput,
    });
    if (signature === lastSignatureRef.current) return;

    const timer = window.setTimeout(() => {
      const entry = buildHistoryEntry(activeDomain, true);
      if (!entry) return;
      lastSignatureRef.current = signature;
      setHistory((prev) => [entry, ...prev].slice(0, 150));
    }, 750);

    return () => window.clearTimeout(timer);
  }, [activeTab, activeDomain, isoInput, springInput, sealInput, gearInput, buildHistoryEntry]);

  const handleManualSave = (domain: ActiveModelDomain) => {
    const entry = buildHistoryEntry(domain, false);
    if (!entry) return;
    setHistory((prev) => [entry, ...prev].slice(0, 150));
  };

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
      unbalanceFactorK: s.balanceFactorK ?? prev.unbalanceFactorK,
      pvLimitPsiFpm: s.pvLimitPsiFpm ?? prev.pvLimitPsiFpm,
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

  const printData: PrintReportData = useMemo(() => {
    if (activeDomain === 'bearing') {
      const out = iso281Model.calculate(isoInput);
      const ref = references.find((r) => r.id === iso281Model.referenceId) ?? null;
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
          { parameter: 'Dynamic Rating', symbol: 'C', value: `${isoInput.dynamicLoadRatingC_kN}`, unit: 'kN' },
          { parameter: 'Static Rating', symbol: 'C₀', value: `${isoInput.staticLoadRatingC0_kN}`, unit: 'kN' },
          { parameter: 'Fatigue Limit', symbol: 'Pᵤ', value: `${isoInput.fatigueLoadLimitPu_kN}`, unit: 'kN' },
          { parameter: 'Limiting Speed', symbol: 'n_lim', value: `${isoInput.limitingSpeedRpm.toLocaleString()}`, unit: 'RPM' },
        ],
        inputs: [
          { parameter: 'Equivalent Load', symbol: 'P', value: `${isoInput.equivalentLoadP_kN}`, unit: 'kN' },
          { parameter: 'Operating Speed', symbol: 'n', value: `${isoInput.rpm.toLocaleString()}`, unit: 'RPM' },
          { parameter: 'Target Reliability', symbol: 'R', value: `${isoInput.reliabilityPercent}`, unit: '%' },
          { parameter: 'Viscosity Ratio', symbol: 'κ', value: `${isoInput.lubricationKappa}`, unit: 'ν/ν₁' },
          { parameter: 'Contamination Factor', symbol: 'e_C', value: `${isoInput.contaminationEc}`, unit: '—' },
        ],
        outputs: [
          { parameter: 'Basic L₁₀', symbol: 'L₁₀', value: out.l10MillionRev.toFixed(2), unit: 'M rev' },
          { parameter: 'Basic L₁₀ₕ', symbol: 'L₁₀ₕ', value: out.l10Hours.toFixed(1), unit: 'hours' },
          { parameter: 'Modified L_nmh', symbol: 'L_nmh', value: out.l10mHours.toFixed(1), unit: 'hours' },
          { parameter: 'Static Safety', symbol: 's₀', value: `${out.staticSafetyFactorS0.toFixed(2)}×`, unit: 'C₀/P' },
        ],
        traceSteps: out.traceSteps,
        assumptions: iso281Model.assumptions,
        validation: out.validation,
        reference: ref,
      };
    }

    if (activeDomain === 'spring') {
      const out = nswc11SpringsModel.calculate(springInput);
      const refId = SPRING_REFERENCE_IDS[springInput.springType];
      const ref = references.find((r) => r.id === refId) ?? null;
      return {
        moduleTitle: 'NSWC-11 Chapter 4 Mechanical Springs Predictor',
        modelVersion: nswc11SpringsModel.version,
        componentName: springInput.designation ?? springInput.springType,
        componentSpecs: [
          { parameter: 'Spring Geometry', symbol: 'Type', value: springInput.springType, unit: '' },
          { parameter: 'Material', symbol: 'Mat', value: springInput.materialName ?? 'Custom', unit: '' },
          { parameter: 'Tensile Strength', symbol: 'T_S', value: springInput.tensileStrengthPsi.toLocaleString(), unit: 'psi' },
          { parameter: 'Base Failure Rate', symbol: 'λ_SP,B', value: `${out.baseFailureRateLambdaB}`, unit: '/10⁶ hr' },
        ],
        inputs: [
          { parameter: 'Wire / Thickness', symbol: 'D_W / t', value: `${springInput.wireDiameterIn} / ${springInput.thicknessIn}`, unit: 'in' },
          { parameter: 'Coil / OD', symbol: 'D_C / OD', value: `${springInput.meanCoilDiameterIn} / ${springInput.odIn}`, unit: 'in' },
          { parameter: 'Deflection', symbol: 'δ / f', value: `${springInput.deflectionIn}`, unit: 'in' },
          { parameter: 'Cycle Rate', symbol: 'CR', value: `${springInput.cycleRateCpm}`, unit: 'cpm' },
          { parameter: 'Env / QC Factors', symbol: 'C_R, C_M', value: `${springInput.corrosiveFactorCR}, ${springInput.manufacturingFactorCM}`, unit: '—' },
        ],
        outputs: [
          { parameter: 'Base Rate λ_SP,B', symbol: 'λ_SP,B', value: out.baseFailureRateLambdaB.toFixed(1), unit: '/10⁶ hr' },
          { parameter: 'Predicted λ_SP', symbol: 'λ_SP', value: out.failureRatePerMillionHours.toFixed(4), unit: '/10⁶ hr' },
          { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
          { parameter: 'Cycle Factor', symbol: 'C_CS', value: out.factors.CCS.toFixed(3), unit: '×' },
        ],
        traceSteps: out.traceSteps,
        assumptions: nswc11SpringsModel.assumptions,
        validation: out.validation,
        reference: ref,
      };
    }

    if (activeDomain === 'seal') {
      const out = nswc11SealsModel.calculate(sealInput);
      const refId =
        sealInput.sealCategory === 'mechanical'
          ? 'seals-mechanical'
          : sealInput.sealCategory === 'dynamic'
          ? 'seals-dynamic'
          : 'seals-static-gaskets';
      const ref = references.find((r) => r.id === refId) ?? null;
      return {
        moduleTitle: 'NSWC-11 Chapter 3 Seals & Gaskets Predictor',
        modelVersion: nswc11SealsModel.version,
        componentName: sealInput.designation ?? sealInput.sealCategory,
        componentSpecs: [
          { parameter: 'Seal Category', symbol: 'Type', value: sealInput.sealCategory, unit: '' },
          { parameter: 'Rated Temp', symbol: 'T_R', value: `${sealInput.ratedTempF}`, unit: '°F' },
          { parameter: 'Seal Diameter', symbol: 'D_SL / d', value: `${sealInput.sealInnerDiameterIn}`, unit: 'in' },
          { parameter: 'Base Failure Rate', symbol: 'λ_SE,B', value: `${out.baseFailureRateLambdaB}`, unit: '/10⁶ hr' },
        ],
        inputs: [
          { parameter: 'Pressure Diff', symbol: 'ΔP', value: `${sealInput.pressureDiffPsi}`, unit: 'psi' },
          { parameter: 'Allowable Leak', symbol: 'Q_f', value: `${sealInput.allowableLeakageIn3Min}`, unit: 'in³/min' },
          { parameter: 'Surface Finish', symbol: 'f', value: `${sealInput.surfaceFinishMicroIn}`, unit: 'µin RMS' },
          { parameter: 'Operating Temp', symbol: 'T_O', value: `${sealInput.operatingTempF}`, unit: '°F' },
          { parameter: 'Filter / Flow', symbol: 'C_o / FR', value: `${sealInput.filterSizeMicrons}µm / ${sealInput.flowRateGpm}`, unit: 'GPM' },
        ],
        outputs: [
          { parameter: 'Base Rate λ_SE,B', symbol: 'λ_SE,B', value: out.baseFailureRateLambdaB.toFixed(1), unit: '/10⁶ hr' },
          { parameter: 'Predicted λ_SE', symbol: 'λ_SE', value: out.failureRatePerMillionHours.toFixed(4), unit: '/10⁶ hr' },
          { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
          { parameter: 'Operating PV', symbol: 'PV_OP', value: Math.round(out.operatingPvPsiFpm).toLocaleString(), unit: 'psi·fpm' },
        ],
        traceSteps: out.traceSteps,
        assumptions: nswc11SealsModel.assumptions,
        validation: out.validation,
        reference: ref,
      };
    }

    const out = nswc11GearsModel.calculate(gearInput);
    const ref =
      references.find((r) => r.id === (gearInput.modelKind === 'spline' ? 'splines' : 'gears')) ??
      null;
    return {
      moduleTitle: 'NSWC-11 Chapter 8 Gears & Splines Predictor',
      modelVersion: nswc11GearsModel.version,
      componentName: gearInput.designation ?? gearInput.modelKind,
      componentSpecs: [
        { parameter: 'Model Kind', symbol: 'Kind', value: gearInput.modelKind, unit: '' },
        { parameter: 'Design Speed', symbol: 'V_d', value: `${gearInput.designSpeedRpm}`, unit: 'RPM' },
        { parameter: 'Design Load', symbol: 'L_D', value: `${gearInput.designLoadLbs}`, unit: 'lbs' },
        { parameter: 'AGMA Service', symbol: 'C_GV', value: `${gearInput.agmaServiceFactorCGV}`, unit: '—' },
      ],
      inputs: [
        { parameter: 'Operating Speed', symbol: 'V_o', value: `${gearInput.operatingSpeedRpm}`, unit: 'RPM' },
        { parameter: 'Operating Load', symbol: 'L_O', value: `${gearInput.operatingLoadLbs}`, unit: 'lbs' },
        { parameter: 'Misalignment', symbol: 'A_E', value: `${gearInput.misalignmentDeg.toFixed(3)}`, unit: 'deg' },
        { parameter: 'Operating Temp', symbol: 'T_AT', value: `${gearInput.operatingTempF}`, unit: '°F' },
        { parameter: 'Viscosity Ratio', symbol: 'ν_O/ν_L', value: `${(gearInput.specViscosityLbMinIn2 / gearInput.usedViscosityLbMinIn2).toFixed(2)}`, unit: '—' },
      ],
      outputs: [
        { parameter: 'Base Rate λ_B', symbol: 'λ_B', value: out.baseFailureRateLambdaB.toFixed(2), unit: out.primaryUnit },
        { parameter: 'Predicted λ', symbol: 'λ', value: out.primaryFailureRate.toFixed(2), unit: out.primaryUnit },
        { parameter: 'Hourly Rate', symbol: 'λ_hr', value: out.hourlyFailureRatePerMillionHr.toFixed(2), unit: '/10⁶ hr' },
        { parameter: 'Implied MTTF', symbol: 'MTTF', value: Math.round(out.impliedMeanHours).toLocaleString(), unit: 'hours' },
      ],
      traceSteps: out.traceSteps,
      assumptions: nswc11GearsModel.assumptions,
      validation: out.validation,
      reference: ref,
    };
  }, [activeDomain, isoInput, springInput, sealInput, gearInput]);

  const headerMeta = TAB_TITLES[activeTab];
  const activeComponentLabel =
    activeDomain === 'bearing'
      ? isoInput.designation ?? 'Custom Bearing'
      : activeDomain === 'spring'
      ? springInput.designation ?? springInput.springType
      : activeDomain === 'seal'
      ? sealInput.designation ?? sealInput.sealCategory
      : gearInput.designation ?? gearInput.modelKind;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        historyCount={history.length}
      />

      <div className="print-shell-reset lg:ml-68 min-h-screen flex flex-col">
        {/* Sticky Engineering Top Bar */}
        <header className="no-print sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {headerMeta.title}
              </h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {headerMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-mono font-medium text-slate-700 max-w-60 truncate">
              <WifiOff className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">Offline · {activeComponentLabel}</span>
            </span>

            <button
              type="button"
              onClick={() => {
                setActiveTab('calculator');
                setTimeout(() => window.print(), 60);
              }}
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-3 sm:px-3.5 py-2 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print / Save PDF Report</span>
              <span className="sm:hidden">PDF</span>
            </button>
          </div>
        </header>

        {/* Main View Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {activeTab === 'calculator' && (
            <>
              {/* 4-Model Selector Bar (Screen Only) */}
              <div className="no-print mb-5 bg-white rounded-xl border border-slate-200 p-2 shadow-2xs flex flex-wrap gap-1.5">
                {(
                  [
                    ['bearing', 'ISO 281:2007 Bearings'],
                    ['spring', 'NSWC-11 Ch. 4 Springs'],
                    ['seal', 'NSWC-11 Ch. 3 Seals'],
                    ['gear', 'NSWC-11 Ch. 8 Gears & Splines'],
                  ] as [ActiveModelDomain, string][]
                ).map(([domain, label]) => (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => setActiveDomain(domain)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeDomain === domain
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Print-Only Report Header (College/Project Block + Specs + Inputs + Outputs) */}
              <PrintReportHeader data={printData} />

              {activeDomain === 'bearing' && (
                <CalculatorView
                  bearings={catalog.bearings}
                  selectedBearingId={selectedBearingId}
                  input={isoInput}
                  onSelectBearing={handleSelectBearing}
                  onChangeInput={setIsoInput}
                  onSaveHistory={() => handleManualSave('bearing')}
                  onPrint={() => window.print()}
                />
              )}

              {activeDomain === 'spring' && (
                <SpringCalculatorPanel
                  springs={catalog.springs}
                  input={springInput}
                  onChangeInput={setSpringInput}
                  onSaveManual={() => handleManualSave('spring')}
                  onPrint={() => window.print()}
                />
              )}

              {activeDomain === 'seal' && (
                <SealCalculatorPanel
                  seals={catalog.seals}
                  input={sealInput}
                  onChangeInput={setSealInput}
                  onSaveManual={() => handleManualSave('seal')}
                  onPrint={() => window.print()}
                />
              )}

              {activeDomain === 'gear' && (
                <GearCalculatorPanel
                  gears={catalog.gears}
                  input={gearInput}
                  onChangeInput={setGearInput}
                  onSaveManual={() => handleManualSave('gear')}
                  onPrint={() => window.print()}
                />
              )}

              {/* Print-Only Report Footer (Glass-Box Trace + Assumptions/Limits + Citations) */}
              <PrintReportFooter data={printData} />
            </>
          )}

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

          {activeTab === 'history' && (
            <HistoryView
              entries={history}
              onReloadEntry={handleReloadHistory}
              onDeleteEntry={(id) => setHistory((prev) => prev.filter((e) => e.id !== id))}
              onClearAll={() => setHistory([])}
              onImportEntries={handleImportEntries}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
