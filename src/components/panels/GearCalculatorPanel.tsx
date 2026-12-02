import { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  AGMA_SERVICE_FACTOR_TABLE,
  nswc11GearsModel,
  type GearModelKind,
  type Nswc11GearInput,
} from '../../lib/models/nswc11_gears';
import type { GearComponent } from '../../types/domain';
import {
  FactorContributionChart,
  GlassBoxTraceCard,
  GuardrailBanner,
  SaveAndPrintActions,
  type FactorChartDatum,
} from './SharedModuleUI';

interface GearCalculatorPanelProps {
  gears: GearComponent[];
  input: Nswc11GearInput;
  onChangeInput: (next: Nswc11GearInput) => void;
  onSaveManual: () => void;
  onPrint: () => void;
}

type ShockClass = 'uniform' | 'medium-shock' | 'heavy-shock';

export function GearCalculatorPanel({
  gears,
  input,
  onChangeInput,
  onSaveManual,
  onPrint,
}: GearCalculatorPanelProps) {
  const [primeMover, setPrimeMover] = useState<ShockClass>('uniform');
  const [drivenLoad, setDrivenLoad] = useState<ShockClass>('medium-shock');

  const output = useMemo(() => nswc11GearsModel.calculate(input), [input]);

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    const entries: [string, number | undefined][] = [
      ['C_GS', f.CGS],
      ['C_GP', f.CGP],
      ['C_GA', f.CGA],
      ['C_GL', f.CGL],
      ['C_GT', f.CGT],
      ['C_GV', f.CGV],
    ];
    return entries
      .filter(([, v]) => v !== undefined && Number.isFinite(v))
      .map(([name, v]) => ({ name, value: Number((v as number).toFixed(4)) }));
  }, [output.factors]);

  const handleLoadCatalogPreset = (id: string) => {
    const g = gears.find((item) => item.id === id);
    if (!g) return;
    onChangeInput({
      ...input,
      designation: g.designation,
      modelKind: 'gear',
      designSpeedRpm: g.designSpeedRpm,
      operatingSpeedRpm: Math.round(g.designSpeedRpm * 0.8),
      designLoadLbs: g.designLoadLbs,
      operatingLoadLbs: Math.round(g.designLoadLbs * 0.6),
      misalignmentDeg: g.misalignmentDeg,
      agmaServiceFactorCGV: g.agmaServiceFactor,
    });
  };

  const handleAgmaMatrix = (pm: ShockClass, dl: ShockClass) => {
    setPrimeMover(pm);
    setDrivenLoad(dl);
    onChangeInput({
      ...input,
      agmaServiceFactorCGV: AGMA_SERVICE_FACTOR_TABLE[pm][dl],
    });
  };

  return (
    <div className="space-y-5">
      <GuardrailBanner validation={output.validation} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="no-print xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                NSWC-11 Ch. 8 Gear &amp; Spline Parameters
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Eq. (8-2) Gear Drive &amp; Eqs. (8-11–8-13) Spline Coupling
              </p>
            </div>
            <span className="font-mono text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-semibold">
              NSWC Ch. 8
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catalogue Gear Preset
            </label>
            <select
              value=""
              onChange={(e) => handleLoadCatalogPreset(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium"
            >
              <option value="" disabled>
                Load sample gear from Catalogue...
              </option>
              {gears.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.designation} ({g.subType})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['gear', 'spline'] as GearModelKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => onChangeInput({ ...input, modelKind: kind })}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  input.modelKind === kind
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {kind === 'gear' ? 'Gear Mesh (Eq. 8-2)' : 'Spline Coupling (Eq. 8-13)'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operating Speed V_o (RPM)
              </label>
              <input
                type="number"
                step="50"
                value={input.operatingSpeedRpm}
                onChange={(e) =>
                  onChangeInput({ ...input, operatingSpeedRpm: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Design Speed V_d (RPM)
              </label>
              <input
                type="number"
                step="50"
                value={input.designSpeedRpm}
                onChange={(e) =>
                  onChangeInput({ ...input, designSpeedRpm: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            {input.modelKind === 'gear' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Operating Load L_O (lbs)
                  </label>
                  <input
                    type="number"
                    step="50"
                    value={input.operatingLoadLbs}
                    onChange={(e) =>
                      onChangeInput({ ...input, operatingLoadLbs: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Design Load L_D (lbs)
                  </label>
                  <input
                    type="number"
                    step="50"
                    value={input.designLoadLbs}
                    onChange={(e) =>
                      onChangeInput({ ...input, designLoadLbs: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Design Life (revolutions)
                  </label>
                  <input
                    type="number"
                    step="10000000"
                    value={input.designLifeRevolutions}
                    onChange={(e) =>
                      onChangeInput({
                        ...input,
                        designLifeRevolutions: Number(e.target.value),
                      })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spline Length G_L (in)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={input.splineLengthIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, splineLengthIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spline Dia G_D (in)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={input.splineDiameterIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, splineDiameterIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Torque G_T (in-lbs)
                  </label>
                  <input
                    type="number"
                    step="100"
                    value={input.splineTorqueInLbs}
                    onChange={(e) =>
                      onChangeInput({ ...input, splineTorqueInLbs: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hardness G_B (lbs/in²)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={input.toothHardnessPsi}
                    onChange={(e) =>
                      onChangeInput({ ...input, toothHardnessPsi: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Misalignment A_E (deg)
              </label>
              <input
                type="number"
                step="0.05"
                value={input.misalignmentDeg}
                onChange={(e) =>
                  onChangeInput({ ...input, misalignmentDeg: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operating Temp T_AT (°F)
              </label>
              <input
                type="number"
                step="10"
                value={input.operatingTempF}
                onChange={(e) =>
                  onChangeInput({ ...input, operatingTempF: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Spec Viscosity ν_O
              </label>
              <input
                type="number"
                step="1e-7"
                value={input.specViscosityLbMinIn2}
                onChange={(e) =>
                  onChangeInput({ ...input, specViscosityLbMinIn2: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Used Viscosity ν_L
              </label>
              <input
                type="number"
                step="1e-7"
                value={input.usedViscosityLbMinIn2}
                onChange={(e) =>
                  onChangeInput({ ...input, usedViscosityLbMinIn2: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div className="col-span-2 bg-slate-50 rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>AGMA Service Factor C_GV (Table 8-1)</span>
                <span className="font-mono text-blue-700">
                  C_GV = {input.agmaServiceFactorCGV.toFixed(2)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={primeMover}
                  onChange={(e) =>
                    handleAgmaMatrix(e.target.value as ShockClass, drivenLoad)
                  }
                  className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                >
                  <option value="uniform">Prime Mover: Uniform</option>
                  <option value="medium-shock">Prime Mover: Medium Shock</option>
                  <option value="heavy-shock">Prime Mover: Heavy Shock</option>
                </select>
                <select
                  value={drivenLoad}
                  onChange={(e) =>
                    handleAgmaMatrix(primeMover, e.target.value as ShockClass)
                  }
                  className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                >
                  <option value="uniform">Driven Load: Uniform</option>
                  <option value="medium-shock">Driven Load: Medium Shock</option>
                  <option value="heavy-shock">Driven Load: Heavy Shock</option>
                </select>
              </div>
            </div>
          </div>

          <SaveAndPrintActions onSave={onSaveManual} onPrint={onPrint} />
        </div>

        <div className="xl:col-span-7 space-y-5">
          <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Base Rate λ<sub>B</sub>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
                {output.baseFailureRateLambdaB >= 1000
                  ? output.baseFailureRateLambdaB.toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })
                  : output.baseFailureRateLambdaB.toFixed(3)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">{output.primaryUnit}</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Predicted λ
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-blue-700 tabular-nums">
                {output.primaryFailureRate >= 1000
                  ? output.primaryFailureRate.toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })
                  : output.primaryFailureRate.toFixed(3)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">{output.primaryUnit}</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Hourly Rate
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
                {output.hourlyFailureRatePerMillionHr >= 1000
                  ? output.hourlyFailureRatePerMillionHr.toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })
                  : output.hourlyFailureRatePerMillionHr.toFixed(2)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">failures / 10⁶ hr</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Implied MTTF
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-emerald-700 tabular-nums">
                {Number.isFinite(output.impliedMeanHours)
                  ? output.impliedMeanHours >= 10000
                    ? output.impliedMeanHours.toLocaleString('en-US', {
                        maximumFractionDigits: 0,
                      })
                    : output.impliedMeanHours.toFixed(1)
                  : '∞'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">Operating Hours</div>
            </div>
          </div>

          <FactorContributionChart
            title="NSWC-11 Ch. 8 Gear / Spline Multiplying Factor Profile"
            subtitle="Speed (C_GS), Load (C_GP), Misalignment (C_GA), Viscosity (C_GL), Temp (C_GT) & AGMA (C_GV)"
            data={factorChartData}
          />

          <GlassBoxTraceCard
            title="Glass-Box Gear & Spline Trace (NSWC-11 Ch. 8)"
            steps={output.traceSteps}
            copyHeader={`MECH-RELY Lite — NSWC-11 ${input.modelKind.toUpperCase()} Trace (${input.designation ?? 'Custom'})`}
          />
        </div>
      </div>
    </div>
  );
}
