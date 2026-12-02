import { useMemo } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { iso281Model, type Iso281Input } from '../lib/models/iso281';
import { nswc11GearsModel, type Nswc11GearInput } from '../lib/models/nswc11_gears';
import { nswc11SealsModel, type Nswc11SealInput } from '../lib/models/nswc11_seals';
import { nswc11SpringsModel, type Nswc11SpringInput } from '../lib/models/nswc11_springs';
import type { ActiveModelDomain, AnyModelInput } from '../types/domain';

interface BenchmarksViewProps {
  onLoadBenchmark: (domain: ActiveModelDomain, input: AnyModelInput, bearingId?: string) => void;
}

interface BenchmarkDefinition {
  id: string;
  domain: ActiveModelDomain;
  bearingId?: string;
  name: string;
  standardRef: string;
  inputSummary: string;
  expectedValue: number;
  unit: string;
  run: () => { calculated: number; input: AnyModelInput; formulaNote: string };
}

const FIVE_BENCHMARKS: BenchmarkDefinition[] = [
  {
    id: 'bm-1-iso281-ball',
    domain: 'bearing',
    bearingId: 'skf-6206',
    name: '1. SKF 6206 Centrifugal Pump Bearing (Ball)',
    standardRef: 'ISO 281:2007 (p = 3, R = 90%)',
    inputSummary: 'C = 20.3 kN, P = 3.5 kN, n = 1450 RPM, a_ISO = 1.50',
    expectedValue: 2242.6667,
    unit: 'L10h (hours)',
    run: () => {
      const input: Iso281Input = {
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
        aIsoOverride: 1.5,
      };
      const out = iso281Model.calculate(input);
      return {
        calculated: out.l10Hours,
        input,
        formulaNote: 'L10 = (20.3/3.5)^3 = 195.112 M rev; L10h = (10^6 / (60 × 1450)) × 195.112',
      };
    },
  },
  {
    id: 'bm-2-iso281-roller',
    domain: 'bearing',
    bearingId: 'skf-nu-206-ecp',
    name: '2. SKF NU 206 ECP Gearbox Roller Bearing',
    standardRef: 'ISO 281:2007 (p = 10/3, R = 95%)',
    inputSummary: 'C = 44.0 kN, P = 8.8 kN, n = 1200 RPM, a1 = 0.64, a_ISO = 2.0',
    expectedValue: 213.7471,
    unit: 'L10 (M rev)',
    run: () => {
      const input: Iso281Input = {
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
      };
      const out = iso281Model.calculate(input);
      return {
        calculated: out.l10MillionRev,
        input,
        formulaNote: 'L10 = (44.0 / 8.8)^(10/3) = 5^(3.3333) = 213.7471 M rev',
      };
    },
  },
  {
    id: 'bm-3-nswc-spring',
    domain: 'spring',
    name: '3. Helical Compression Spring Baseline',
    standardRef: 'NSWC-11 Ch. 4 Sec. 4.4.1 Eq. (4-6)',
    inputSummary: 'GM=11.5e6, TS=190k, Dw=0.085", Dc=0.58", Na=14, δ=1.07", CR=300 cpm',
    expectedValue: 23.7936,
    unit: 'λ_SP (/10⁶ hr)',
    run: () => {
      const input: Nswc11SpringInput = {
        designation: 'NSWC-11 Ch. 4 Nominal Compression Spring',
        springType: 'compression',
        materialName: 'Hard Drawn Steel',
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
      const out = nswc11SpringsModel.calculate(input);
      return {
        calculated: out.failureRatePerMillionHours,
        input,
        formulaNote: 'λ_SP = 23.8 × 1^7 × (KW=1.21889/1.219)^3 = 23.7936 failures/10^6 hr',
      };
    },
  },
  {
    id: 'bm-4-nswc-seal',
    domain: 'seal',
    name: '4. Static Circular O-Ring Seal',
    standardRef: 'NSWC-11 Ch. 3 Sec. 3.2.3 Eq. (3-7)',
    inputSummary: 'ΔP=1500 psi, Qf=0.055 in³/m, D_SL=1.0", M/C=0.55, f=15 µin, FR=10 GPM',
    expectedValue: 0.0213,
    unit: 'λ_SE (/10⁶ hr)',
    run: () => {
      const input: Nswc11SealInput = {
        designation: 'NSWC-11 Ch. 3 Benchmark Static Seal',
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
      };
      const out = nswc11SealsModel.calculate(input);
      return {
        calculated: out.failureRatePerMillionHours,
        input,
        formulaNote: 'λ_SE = 2.4 × 0.25(CP) × 1.0(CQ) × 1.42(CDL) × 1.0(CH) × 0.25(CF) × 1.0(CV) × 1.0(CT) × 0.1(CN) = 0.0213',
      };
    },
  },
  {
    id: 'bm-5-nswc-gear',
    domain: 'gear',
    name: '5. Spur Gear Mesh Baseline (10⁸-Rev Life)',
    standardRef: 'NSWC-11 Ch. 8 Sec. 8.4 Eq. (8-2)',
    inputSummary: 'Vo=Vd=1000 RPM, Lo=500 lb, Ld=1000 lb, AE=0.006 rad, T=150°F, CGV=1.0',
    expectedValue: 1200.0,
    unit: 'λ_G (/10⁶ hr)',
    run: () => {
      const input: Nswc11GearInput = {
        designation: 'NSWC-11 Ch. 8 Benchmark Spur Gear',
        modelKind: 'gear',
        operatingSpeedRpm: 1000,
        designSpeedRpm: 1000,
        operatingLoadLbs: 500,
        designLoadLbs: 1000,
        misalignmentDeg: (0.006 * 180) / Math.PI,
        specViscosityLbMinIn2: 2e-6,
        usedViscosityLbMinIn2: 2e-6,
        operatingTempF: 150,
        agmaServiceFactorCGV: 1.0,
        designLifeRevolutions: 1e8,
        splineLengthIn: 2.0,
        splineDiameterIn: 1.5,
        splineTorqueInLbs: 4800,
        toothHardnessPsi: 300_000,
      };
      const out = nswc11GearsModel.calculate(input);
      return {
        calculated: out.primaryFailureRate,
        input,
        formulaNote: 'λ_G,B = (1000×60×10^6)/10^8 = 600; C_GS = 1 + 1^0.7 = 2.0; λ_G = 600 × 2.0 × 1^5 = 1200.0',
      };
    },
  },
];

export function BenchmarksView({ onLoadBenchmark }: BenchmarksViewProps) {
  const rows = useMemo(
    () =>
      FIVE_BENCHMARKS.map((bm) => {
        const res = bm.run();
        const pctErr =
          (Math.abs(res.calculated - bm.expectedValue) / Math.max(1e-12, Math.abs(bm.expectedValue))) *
          100;
        const pass = pctErr < 0.01;
        return {
          bm,
          calculated: res.calculated,
          input: res.input,
          formulaNote: res.formulaNote,
          pctErr,
          pass,
        };
      }),
    []
  );

  const passCount = rows.filter((r) => r.pass).length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Live Verification Benchmarks (5 Textbook &amp; NSWC-11 Examples)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Executes live TypeScript math kernels on load against closed-form analytical targets
            (Pass criterion: % Error &lt; 0.01%)
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-mono font-semibold shrink-0 ${
            passCount === rows.length
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {passCount} / {rows.length} PASS
        </span>
      </div>

      {/* PASS / FAIL Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                <th className="py-3 px-4">Benchmark Example</th>
                <th className="py-3 px-3">Standard / Section</th>
                <th className="py-3 px-3 font-mono text-right">Expected</th>
                <th className="py-3 px-3 font-mono text-right">Calculated (Live TS)</th>
                <th className="py-3 px-3 font-mono text-right">% Error</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ bm, calculated, input, formulaNote, pctErr, pass }) => (
                <tr key={bm.id} className="hover:bg-slate-50/70 transition-colors align-top">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{bm.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{bm.inputSummary}</div>
                    <div className="font-mono text-[10.5px] text-slate-600 mt-1 bg-slate-50 border border-slate-200/80 rounded px-2 py-1">
                      {formulaNote}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600 font-medium whitespace-nowrap">
                    {bm.standardRef}
                  </td>
                  <td className="py-3 px-3 font-mono text-right tabular-nums whitespace-nowrap">
                    <div className="font-semibold text-slate-900">{bm.expectedValue.toFixed(4)}</div>
                    <div className="text-[10px] text-slate-400">{bm.unit}</div>
                  </td>
                  <td className="py-3 px-3 font-mono text-right tabular-nums whitespace-nowrap">
                    <div className="font-bold text-blue-700">{calculated.toFixed(4)}</div>
                    <div className="text-[10px] text-slate-400">{bm.unit}</div>
                  </td>
                  <td className="py-3 px-3 font-mono text-right tabular-nums whitespace-nowrap">
                    {pctErr.toFixed(5)}%
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-bold border ${
                        pass
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {pass ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                      {pass ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onLoadBenchmark(bm.domain, input, bm.bearingId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Inspect <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ISO 281:2007 vs NSWC-11 Ch. 7 Audit Note */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-2">
        <h3 className="text-sm font-bold text-slate-900">
          Standard Reconciliation: ISO 281:2007 vs. NSWC-11 Chapter 7 (MATH_SPEC.md)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-700 pt-1">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-bold text-slate-900 mb-1">1. Roller Exponent</div>
            ISO 281:2007 uses exact <span className="font-mono font-semibold">p = 10/3 (3.333)</span>{' '}
            for roller bearings, whereas NSWC-11 Eq. (7-1) rounds to{' '}
            <span className="font-mono font-semibold">y = 3.3</span>.
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-bold text-slate-900 mb-1">2. Life vs. Failure Rate</div>
            ISO 281 outputs survival-quantile fatigue life (<span className="font-mono">L₁₀, L₁₀m</span>),
            NOT constant-failure-rate MTBF. NSWC-11 converts via <span className="font-mono">C_R = 0.29 (L₅₀)</span> as an assembly-sum heuristic.
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950">
            <div className="font-bold mb-1">3. NSWC-11 [VERIFY] Unit Bug</div>
            NSWC-11 p. 7-11 writes <span className="font-mono">λ_BE,B = 1/L₁₀ₕ</span> while labeling units
            as failures/10⁶ hr (missing the 10⁶ numerator). MECH-RELY Lite flags this explicitly.
          </div>
        </div>
      </div>
    </div>
  );
}
