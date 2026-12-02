import { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  SEAL_CONTAMINANT_PRESETS,
  SEAL_FLUID_PRESETS,
  SEAL_MATERIAL_PRESETS,
  nswc11SealsModel,
  type Nswc11SealInput,
  type SealCategory,
} from '../../lib/models/nswc11_seals';
import type { SealComponent } from '../../types/domain';
import {
  FactorContributionChart,
  GlassBoxTraceCard,
  GuardrailBanner,
  SaveAndPrintActions,
  type FactorChartDatum,
} from './SharedModuleUI';

interface SealCalculatorPanelProps {
  seals: SealComponent[];
  input: Nswc11SealInput;
  onChangeInput: (next: Nswc11SealInput) => void;
  onSaveManual: () => void;
  onPrint: () => void;
}

const SEAL_CATEGORIES: { id: SealCategory; label: string }[] = [
  { id: 'static-circular', label: 'Static Circular Seal / O-Ring (Eq. 3-7)' },
  { id: 'static-gasket', label: 'Static Flat Gasket (Eq. 3-7)' },
  { id: 'dynamic', label: 'Dynamic Seal (Eq. 3-14)' },
  { id: 'mechanical', label: 'Balanced Mechanical Seal (Eq. 3-16)' },
];

export function SealCalculatorPanel({
  seals,
  input,
  onChangeInput,
  onSaveManual,
  onPrint,
}: SealCalculatorPanelProps) {
  const [selectedFluid, setSelectedFluid] = useState<string>('MIL-H-83282');
  const [useFluidLookup, setUseFluidLookup] = useState<boolean>(input.cNuOverride !== undefined);

  const output = useMemo(() => nswc11SealsModel.calculate(input), [input]);

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    const items: FactorChartDatum[] = [
      { name: 'C_P', value: Number(f.CP.toFixed(4)) },
      { name: 'C_Q', value: Number(f.CQ.toFixed(4)) },
      { name: 'C_DL', value: Number(f.CDL.toFixed(4)) },
      { name: 'C_H', value: Number(f.CH.toFixed(4)) },
      { name: 'C_F', value: Number(f.CF.toFixed(4)) },
      { name: 'C_V', value: Number(f.CV.toFixed(4)) },
      { name: 'C_T', value: Number(f.CT.toFixed(4)) },
      { name: 'C_N', value: Number(f.CN.toFixed(4)) },
      { name: 'C_PV', value: Number(f.CPV.toFixed(4)) },
    ];
    return items;
  }, [output.factors]);

  const handleLoadCatalogPreset = (id: string) => {
    const s = seals.find((item) => item.id === id);
    if (!s) return;
    const cat: SealCategory =
      s.referenceModelId === 'seals-mechanical' ? 'mechanical' : 'static-circular';
    onChangeInput({
      ...input,
      designation: s.designation,
      sealCategory: cat,
      ratedTempF: s.ratedTempF,
      sealInnerDiameterIn: s.innerDiameterIn ?? s.shaftDiameterIn ?? input.sealInnerDiameterIn,
      pressureDiffPsi: s.pressureDiffPsi,
      surfaceFinishMicroIn: s.surfaceFinishMicroIn,
      allowableLeakageIn3Min: s.allowableLeakageIn3Min ?? input.allowableLeakageIn3Min,
      unbalanceFactorK: s.balanceFactorK ?? input.unbalanceFactorK,
      pvLimitPsiFpm: s.pvLimitPsiFpm ?? input.pvLimitPsiFpm,
    });
  };

  const fluidTemps = SEAL_FLUID_PRESETS[selectedFluid] ?? [];

  return (
    <div className="space-y-5">
      <GuardrailBanner validation={output.validation} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="no-print xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                NSWC-11 Ch. 3 Seal &amp; Gasket Parameters
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Static, Dynamic &amp; Mechanical face seals (Tables 3-3 to 3-7)
              </p>
            </div>
            <span className="font-mono text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-semibold">
              NSWC Ch. 3
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catalogue Seal Preset
            </label>
            <select
              value=""
              onChange={(e) => handleLoadCatalogPreset(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium"
            >
              <option value="" disabled>
                Load sample seal from Catalogue...
              </option>
              {seals.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.designation} ({s.subType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Seal Configuration Model
            </label>
            <select
              value={input.sealCategory}
              onChange={(e) =>
                onChangeInput({ ...input, sealCategory: e.target.value as SealCategory })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
            >
              {SEAL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pressure ΔP (psi)
              </label>
              <input
                type="number"
                step="50"
                min="0"
                value={input.pressureDiffPsi}
                onChange={(e) =>
                  onChangeInput({ ...input, pressureDiffPsi: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Allowable Leak Q_f (in³/min)
              </label>
              <input
                type="number"
                step="0.005"
                min="0"
                value={input.allowableLeakageIn3Min}
                onChange={(e) =>
                  onChangeInput({ ...input, allowableLeakageIn3Min: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            {input.sealCategory === 'static-gasket' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gasket Length L (in)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={input.gasketLengthIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, gasketLengthIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gasket Width w (in)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={input.gasketWidthIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, gasketWidthIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Seal Diameter D_SL / d (in)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={input.sealInnerDiameterIn}
                  onChange={(e) =>
                    onChangeInput({ ...input, sealInnerDiameterIn: Number(e.target.value) })
                  }
                  className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Surface Finish f (µin RMS)
              </label>
              <input
                type="number"
                step="2"
                min="1"
                value={input.surfaceFinishMicroIn}
                onChange={(e) =>
                  onChangeInput({ ...input, surfaceFinishMicroIn: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Meyer Hardness M (psi)
              </label>
              <input
                type="number"
                step="50"
                value={input.meyerHardnessPsi}
                onChange={(e) =>
                  onChangeInput({ ...input, meyerHardnessPsi: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Stress C (psi)
              </label>
              <input
                type="number"
                step="50"
                value={input.contactStressPsi}
                onChange={(e) =>
                  onChangeInput({ ...input, contactStressPsi: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Material Preset (Table 3-5)
              </label>
              <select
                value={
                  SEAL_MATERIAL_PRESETS.find((m) => m.ratedTempF === input.ratedTempF)?.name ??
                  'Fluorocarbon'
                }
                onChange={(e) => {
                  const m = SEAL_MATERIAL_PRESETS.find((item) => item.name === e.target.value);
                  if (m) onChangeInput({ ...input, ratedTempF: m.ratedTempF });
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                {SEAL_MATERIAL_PRESETS.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name} ({m.ratedTempF}°F)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operating Temp T_O (°F)
              </label>
              <input
                type="number"
                step="5"
                value={input.operatingTempF}
                onChange={(e) =>
                  onChangeInput({ ...input, operatingTempF: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            {/* Viscosity C_nu */}
            <div className="col-span-2 bg-slate-50 rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useFluidLookup}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setUseFluidLookup(next);
                      onChangeInput({
                        ...input,
                        cNuOverride: next ? fluidTemps[1]?.cNu ?? 1.0 : undefined,
                      });
                    }}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Use Table 3-3 Fluid C_ν Lookup
                </label>
                <span className="font-mono text-xs font-bold text-blue-700">
                  C_ν = {output.factors.CV.toFixed(4)}
                </span>
              </div>

              {useFluidLookup ? (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selectedFluid}
                    onChange={(e) => {
                      const f = e.target.value;
                      setSelectedFluid(f);
                      const first = SEAL_FLUID_PRESETS[f]?.[1] ?? SEAL_FLUID_PRESETS[f]?.[0];
                      if (first) {
                        onChangeInput({ ...input, cNuOverride: first.cNu });
                      }
                    }}
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {Object.keys(SEAL_FLUID_PRESETS).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    value={input.cNuOverride ?? ''}
                    onChange={(e) =>
                      onChangeInput({ ...input, cNuOverride: Number(e.target.value) })
                    }
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono"
                  >
                    {fluidTemps.map((pt) => (
                      <option key={pt.tempF} value={pt.cNu}>
                        {pt.tempF}°F → {pt.cNu}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Dynamic Viscosity ν (lbf-min/in²)
                  </label>
                  <input
                    type="number"
                    step="1e-8"
                    value={input.fluidViscosityLbMinIn2}
                    onChange={(e) =>
                      onChangeInput({
                        ...input,
                        fluidViscosityLbMinIn2: Number(e.target.value),
                      })
                    }
                    className="w-full font-mono rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Filter Size C_o (µm)
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={input.filterSizeMicrons}
                onChange={(e) =>
                  onChangeInput({ ...input, filterSizeMicrons: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Flow Rate FR (GPM)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={input.flowRateGpm}
                onChange={(e) =>
                  onChangeInput({ ...input, flowRateGpm: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Upstream Component Particle Factor N₁₀ (Table 3-4)
              </label>
              <select
                value={input.particleFactorN10}
                onChange={(e) =>
                  onChangeInput({ ...input, particleFactorN10: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {SEAL_CONTAMINANT_PRESETS.map((c) => (
                  <option key={c.name} value={c.n10}>
                    {c.name} — N₁₀ = {c.n10}
                  </option>
                ))}
              </select>
            </div>

            {(input.sealCategory === 'dynamic' || input.sealCategory === 'mechanical') && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Speed V (RPM)
                  </label>
                  <input
                    type="number"
                    step="100"
                    value={input.rotationalSpeedRpm}
                    onChange={(e) =>
                      onChangeInput({ ...input, rotationalSpeedRpm: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Design PV_DS (psi·fpm)
                  </label>
                  <input
                    type="number"
                    step="5000"
                    value={input.designPvPsiFpm}
                    onChange={(e) =>
                      onChangeInput({ ...input, designPvPsiFpm: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </>
            )}
          </div>

          <SaveAndPrintActions onSave={onSaveManual} onPrint={onPrint} />
        </div>

        <div className="xl:col-span-7 space-y-5">
          <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Base Rate λ<sub>SE,B</sub>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
                {output.baseFailureRateLambdaB.toFixed(1)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">failures / 10⁶ hr</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Seal λ<sub>SE</sub>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-blue-700 tabular-nums">
                {output.failureRatePerMillionHours < 0.01 &&
                output.failureRatePerMillionHours > 0
                  ? output.failureRatePerMillionHours.toExponential(2)
                  : output.failureRatePerMillionHours.toFixed(3)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">failures / 10⁶ hr</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Implied MTTF
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-emerald-700 tabular-nums">
                {Number.isFinite(output.impliedMeanHours)
                  ? output.impliedMeanHours >= 1_000_000
                    ? `${(output.impliedMeanHours / 1e6).toFixed(2)}M`
                    : output.impliedMeanHours.toLocaleString('en-US', {
                        maximumFractionDigits: 0,
                      })
                  : '∞'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">Operating Hours</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Operating PV
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
                {Math.round(output.operatingPvPsiFpm).toLocaleString()}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">lb/in² · ft/min</div>
            </div>
          </div>

          <FactorContributionChart
            title="NSWC-11 Ch. 3 Seal Multiplying Factor Profile"
            subtitle="Comparison of pressure, leakage, geometry, finish, viscosity, thermal, contamination & PV multipliers"
            data={factorChartData}
          />

          <GlassBoxTraceCard
            title="Glass-Box Seal Calculation Trace (NSWC-11 Ch. 3)"
            steps={output.traceSteps}
            copyHeader={`MECH-RELY Lite — NSWC-11 Seal Trace (${input.designation ?? input.sealCategory})`}
          />
        </div>
      </div>
    </div>
  );
}
