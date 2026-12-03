import { useMemo, type ReactNode } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { iso281Model, type Iso281Input } from '../lib/models/iso281';
import { nswc11FastenersModel, type Nswc11FastenerInput } from '../lib/models/nswc11_fasteners';
import { nswc11GearsModel, type Nswc11GearInput } from '../lib/models/nswc11_gears';
import { nswc11SealsModel, type Nswc11SealInput } from '../lib/models/nswc11_seals';
import { nswc11ShaftsModel, type Nswc11ShaftInput } from '../lib/models/nswc11_shafts';
import { nswc11SpringsModel, type Nswc11SpringInput } from '../lib/models/nswc11_springs';
import type { ActiveModelDomain, AnyModelInput } from '../types/domain';
import { MathFormula } from './ui/MathFormula';

interface BenchmarksViewProps {
  onLoadBenchmark: (domain: ActiveModelDomain, input: AnyModelInput, bearingId?: string) => void;
}

interface BenchmarkDefinition {
  id: string;
  domain: ActiveModelDomain;
  bearingId?: string;
  name: string;
  standardRef: string;
  inputSummary: ReactNode;
  expectedValue: number;
  unit: ReactNode;
  run: () => { calculated: number; input: AnyModelInput; formulaTex: string };
}

const VERIFIED_BENCHMARKS: BenchmarkDefinition[] = [
  {
    id: 'bm-1-iso281-ball',
    domain: 'bearing',
    bearingId: 'skf-6206',
    name: '1. SKF 6206 Centrifugal Pump Bearing (Ball)',
    standardRef: 'ISO 281:2007 (p = 3, R = 90%)',
    inputSummary: (
      <>
        C = 20.3 kN, P = 3.5 kN, n = 1450 RPM, a<sub>ISO</sub> = 1.50
      </>
    ),
    expectedValue: 2242.6667,
    unit: (
      <>
        L<sub>10h</sub> (hours)
      </>
    ),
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
        formulaTex: String.raw`L_{10} = \left(\frac{20.3}{3.5}\right)^3 = 195.112\;\text{M rev}, \quad L_{10h} = \frac{10^6}{60 \times 1450} \times 195.112`,
      };
    },
  },
  {
    id: 'bm-2-iso281-roller',
    domain: 'bearing',
    bearingId: 'skf-nu-206-ecp',
    name: '2. SKF NU 206 ECP Gearbox Roller Bearing',
    standardRef: 'ISO 281:2007 (p = 10/3, R = 95%)',
    inputSummary: (
      <>
        C = 44.0 kN, P = 8.8 kN, n = 1200 RPM, a<sub>1</sub> = 0.64, a<sub>ISO</sub> = 2.0
      </>
    ),
    expectedValue: 213.7471,
    unit: (
      <>
        L<sub>10</sub> (M rev)
      </>
    ),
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
        formulaTex: String.raw`L_{10} = \left(\frac{44.0}{8.8}\right)^{10/3} = 5^{3.3333} = 213.7471\;\text{M rev}`,
      };
    },
  },
  {
    id: 'bm-3-nswc-spring',
    domain: 'spring',
    name: '3. Helical Compression Spring Baseline',
    standardRef: 'NSWC-11 Ch. 4 Sec. 4.4.1 Eq. (4-6)',
    inputSummary: (
      <>
        G<sub>M</sub>=11.5×10<sup>6</sup>, T<sub>S</sub>=190k, D<sub>W</sub>=0.085&quot;, D
        <sub>C</sub>=0.58&quot;, N<sub>a</sub>=14, δ=1.07&quot;, CR=300 cpm
      </>
    ),
    expectedValue: 23.7936,
    unit: (
      <>
        λ<sub>SP</sub> (/10⁶ hr)
      </>
    ),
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
        formulaTex: String.raw`\lambda_{SP} = 23.8 \times 1^7 \times \left(\frac{K_W = 1.21889}{1.219}\right)^3 = 23.7936\;\text{failures}/10^6\text{ hr}`,
      };
    },
  },
  {
    id: 'bm-4-nswc-seal',
    domain: 'seal',
    name: '4. Static Circular O-Ring Seal',
    standardRef: 'NSWC-11 Ch. 3 Sec. 3.2.3 Eq. (3-7)',
    inputSummary: (
      <>
        ΔP=1500 psi, Q<sub>f</sub>=0.055 in³/m, D<sub>SL</sub>=1.0&quot;, M/C=0.55, f=15 µin, FR=10 GPM
      </>
    ),
    expectedValue: 0.0213,
    unit: (
      <>
        λ<sub>SE</sub> (/10⁶ hr)
      </>
    ),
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
        formulaTex: String.raw`\lambda_{SE} = 2.4 \cdot 0.25(C_P) \cdot 1.0(C_Q) \cdot 1.42(C_{DL}) \cdot 1.0(C_H) \cdot 0.25(C_F) \cdot 1.0(C_\nu) \cdot 1.0(C_T) \cdot 0.1(C_N) = 0.0213`,
      };
    },
  },
  {
    id: 'bm-5-nswc-gear',
    domain: 'gear',
    name: '5. Spur Gear Mesh Baseline (10⁸-Rev Life)',
    standardRef: 'NSWC-11 Ch. 8 Sec. 8.4 Eq. (8-2)',
    inputSummary: (
      <>
        V<sub>o</sub>=V<sub>d</sub>=1000 RPM, L<sub>O</sub>=500 lb, L<sub>D</sub>=1000 lb, A
        <sub>E</sub>=0.006 rad, T=150°F, C<sub>GV</sub>=1.0
      </>
    ),
    expectedValue: 1200.0,
    unit: (
      <>
        λ<sub>G</sub> (/10⁶ hr)
      </>
    ),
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
        formulaTex: String.raw`\lambda_{G,B} = \frac{1000 \times 60 \times 10^6}{10^8} = 600; \quad C_{GS} = 1 + 1^{0.7} = 2.0; \quad \lambda_G = 600 \times 2.0 \times 1^5 = 1200.0`,
      };
    },
  },
  {
    id: 'bm-6-nswc-fastener',
    domain: 'fastener',
    name: '6. M10 ISO 8.8 Pump Casing Fastener',
    standardRef: 'NSWC-11 Ch. 16 Sec. 16.4 Eq. (16-6)',
    inputSummary: (
      <>
        ISO Class 8.8 (λ<sub>F,B</sub>=0.101), Axial UTS≤220 kpsi (C<sub>L</sub>=1.09), T<sub>O</sub>
        =150°F (C<sub>T</sub>=1.0), Med/Norm (C<sub>I</sub>=1.25), Rolled (C<sub>K</sub>=3.0)
      </>
    ),
    expectedValue: 0.4128375,
    unit: (
      <>
        λ<sub>F</sub> (/10⁶ hr)
      </>
    ),
    run: () => {
      const input: Nswc11FastenerInput = {
        designation: 'M10 × 1.5 Casing Stud (ISO 8.8)',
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
      const out = nswc11FastenersModel.calculate(input);
      return {
        calculated: out.failureRatePerMillionHours,
        input,
        formulaTex: String.raw`\lambda_F = 0.101 \cdot 1.0(C_{SZ}) \cdot 1.09(C_L) \cdot 1.0(C_T) \cdot 1.25(C_I) \cdot 3.0(C_K) = 0.4128`,
      };
    },
  },
  {
    id: 'bm-7-nswc-shaft',
    domain: 'shaft',
    name: '7. Stepped Alloy Steel Pump Shaft (Ground)',
    standardRef: 'NSWC-11 Ch. 20 Sec. 20.4 Eq. (20-3)',
    inputSummary: (
      <>
        N=10⁹ cyc, Ground (C<sub>f</sub>=0.89), T=150°F, d=1.0&quot;, D=1.2&quot;, r=0.1&quot;,
        L₁=6&quot;, F=500 lb, b=0.007&quot;, 1000 RPM
      </>
    ),
    expectedValue: 5.936993,
    unit: (
      <>
        λ<sub>SH,hr</sub> (/10⁶ hr)
      </>
    ),
    run: () => {
      const input: Nswc11ShaftInput = {
        designation: 'NSWC-11 Ch. 20 Benchmark Stepped Shaft',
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
      const out = nswc11ShaftsModel.calculate(input);
      return {
        calculated: out.hourlyFailureRatePerMillionHr,
        input,
        formulaTex: String.raw`\lambda_{SH} = 0.001 \cdot 0.89(C_f) \cdot 1.0(C_T) \cdot 0.04505(C_{DY}) \cdot 2.4679(C_{SC}) = 9.895\times 10^{-5}\;/10^6\text{ cyc} \;\Rightarrow\; 5.9370\;/10^6\text{ hr}`,
      };
    },
  },
];

export function BenchmarksView({ onLoadBenchmark }: BenchmarksViewProps) {
  const rows = useMemo(
    () =>
      VERIFIED_BENCHMARKS.map((bm) => {
        const res = bm.run();
        const pctErr =
          (Math.abs(res.calculated - bm.expectedValue) /
            Math.max(1e-12, Math.abs(bm.expectedValue))) *
          100;
        const pass = pctErr < 0.01;
        return {
          bm,
          calculated: res.calculated,
          input: res.input,
          formulaTex: res.formulaTex,
          pctErr,
          pass,
        };
      }),
    []
  );

  const passCount = rows.filter((r) => r.pass).length;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-md border border-[#D1D5DB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#15803D]" />
            Live Verification Benchmarks (7 Textbook &amp; NSWC-11 Examples)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Executed live against <code className="font-mono">src/lib/models/</code> on load
            (Pass criterion: % Error &lt; 0.01%)
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-mono font-semibold shrink-0 tabular-nums ${
            passCount === rows.length
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {passCount} / {rows.length} PASS
        </span>
      </div>

      {/* PASS / FAIL Table */}
      <div className="bg-white rounded-md border border-[#D1D5DB] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#D1D5DB] bg-[#F0F2F5] text-[11px] uppercase tracking-wider text-slate-600 font-semibold h-12">
                <th className="py-3 px-6">Benchmark Example</th>
                <th className="py-3 px-4">Standard / Section</th>
                <th className="py-3 px-4 font-mono text-right">Expected</th>
                <th className="py-3 px-4 font-mono text-right">Calculated</th>
                <th className="py-3 px-4 font-mono text-right">% Error</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D1D5DB]">
              {rows.map(({ bm, calculated, input, formulaTex, pctErr, pass }) => (
                <tr key={bm.id} className="hover:bg-[#F6F7F9] transition-colors align-top">
                  <td className="py-4 px-6">
                    <div className="font-semibold text-[#0F172A] text-sm">{bm.name}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{bm.inputSummary}</div>
                    <div className="text-slate-800 mt-2 bg-[#F6F7F9] border border-[#D1D5DB] rounded px-3 py-2 overflow-x-auto">
                      <MathFormula inline tex={formulaTex} />
                    </div>
                  </td>
                  <td className="py-4 px-4 text-slate-700 font-medium whitespace-nowrap">
                    {bm.standardRef}
                  </td>
                  <td className="py-4 px-4 font-mono text-right tabular-nums whitespace-nowrap">
                    <div className="font-semibold text-[#0F172A]">
                      {bm.expectedValue.toFixed(4)}
                    </div>
                    <div className="text-[11px] text-slate-500">{bm.unit}</div>
                  </td>
                  <td className="py-4 px-4 font-mono text-right tabular-nums whitespace-nowrap">
                    <div className="font-bold text-[#0F172A]">{calculated.toFixed(4)}</div>
                    <div className="text-[11px] text-slate-500">{bm.unit}</div>
                  </td>
                  <td className="py-4 px-4 font-mono text-right tabular-nums whitespace-nowrap text-[#0F172A]">
                    {pctErr.toFixed(5)}%
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-mono text-[11px] font-semibold border ${
                        pass
                          ? 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                          : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                      }`}
                    >
                      {pass ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {pass ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onLoadBenchmark(bm.domain, input, bm.bearingId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                    >
                      Inspect <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ISO 281 vs NSWC-11 Ch. 7 Reconciliation */}
      <div className="bg-white rounded-md border border-[#D1D5DB] p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">
          Standard Reconciliation: ISO 281:2007 vs. NSWC-11 Chapter 7
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700 leading-relaxed">
          <div className="p-4 rounded bg-[#F0F2F5] border border-[#D1D5DB]">
            <div className="font-semibold text-[#0F172A] mb-1">1. Roller Exponent</div>
            ISO 281:2007 uses exact <span className="font-mono font-semibold">p = 10/3 (3.333)</span>{' '}
            for roller bearings; NSWC-11 Eq. (7-1) rounds to{' '}
            <span className="font-mono font-semibold">y = 3.3</span>.
          </div>
          <div className="p-4 rounded bg-[#F0F2F5] border border-[#D1D5DB]">
            <div className="font-semibold text-[#0F172A] mb-1">2. Life vs. Failure Rate</div>
            ISO 281 outputs survival-quantile fatigue life (
            <span className="font-mono">
              L<sub>10</sub>, L<sub>10m</sub>
            </span>
            ), NOT constant-failure-rate MTBF.
          </div>
          <div className="p-4 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#78350F]">
            <div className="font-semibold mb-1">3. NSWC-11 [VERIFY] Unit Bug</div>
            NSWC-11 p. 7-11 writes{' '}
            <span className="font-mono">
              λ<sub>BE,B</sub> = 1/L<sub>10h</sub>
            </span>{' '}
            while stating units as failures/10<sup>6</sup> hr (missing 10<sup>6</sup> numerator).
          </div>
        </div>
      </div>
    </div>
  );
}
