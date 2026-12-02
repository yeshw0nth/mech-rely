import { useMemo } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  SPRING_MATERIAL_PRESETS,
  nswc11SpringsModel,
  type Nswc11SpringInput,
  type SpringType,
} from '../../lib/models/nswc11_springs';
import type { SpringComponent } from '../../types/domain';
import {
  FactorContributionChart,
  GlassBoxTraceCard,
  GuardrailBanner,
  SaveAndPrintActions,
  type FactorChartDatum,
} from './SharedModuleUI';

interface SpringCalculatorPanelProps {
  springs: SpringComponent[];
  input: Nswc11SpringInput;
  onChangeInput: (next: Nswc11SpringInput) => void;
  onSaveManual: () => void;
  onPrint: () => void;
}

const SPRING_TYPES: { id: SpringType; label: string }[] = [
  { id: 'compression', label: 'Compression Spring (Eq. 4-6)' },
  { id: 'extension', label: 'Extension Spring (Sec. 4.4.2)' },
  { id: 'torsion', label: 'Torsion Spring (Eq. 4-12)' },
  { id: 'curved-washer', label: 'Curved Washer (Eq. 4-14)' },
  { id: 'wave-washer', label: 'Wave Washer (Eq. 4-16)' },
  { id: 'belleville-washer', label: 'Belleville Washer (Eq. 4-18)' },
  { id: 'cantilever', label: 'Cantilever Spring (Eq. 4-20)' },
  { id: 'beam', label: 'Beam Spring (Eq. 4-22)' },
];

export function SpringCalculatorPanel({
  springs,
  input,
  onChangeInput,
  onSaveManual,
  onPrint,
}: SpringCalculatorPanelProps) {
  const output = useMemo(() => nswc11SpringsModel.calculate(input), [input]);

  const factorChartData = useMemo<FactorChartDatum[]>(() => {
    const f = output.factors;
    const entries: [string, number | undefined][] = [
      ['C_G', f.CG],
      ['C_E', f.CE],
      ['C_DW', f.CDW],
      ['C_DC', f.CDC],
      ['C_N', f.CN],
      ['C_Y', f.CY],
      ['C_L', f.CL],
      ['C_K', f.CK],
      ['C_t', f.Ct],
      ['C_D', f.CD],
      ['C_f', f.Cf],
      ['C_NW', f.CNW],
      ['C_S', f.CS],
      ['C_CS', f.CCS],
      ['C_R', f.CR],
      ['C_M', f.CM],
    ];
    return entries
      .filter(([, v]) => v !== undefined && Number.isFinite(v))
      .map(([name, v]) => ({ name, value: Number((v as number).toFixed(4)) }));
  }, [output.factors]);

  const handleLoadCatalogPreset = (id: string) => {
    const s = springs.find((item) => item.id === id);
    if (!s) return;
    const mappedType: SpringType =
      s.referenceModelId === 'springs-belleville-washer' ? 'belleville-washer' : 'compression';
    onChangeInput({
      ...input,
      designation: s.designation,
      springType: mappedType,
      materialName: s.material,
      modulusRigidityPsi: s.modulusRigidityPsi ?? input.modulusRigidityPsi,
      modulusElasticityPsi: s.modulusElasticityPsi ?? input.modulusElasticityPsi,
      tensileStrengthPsi: s.tensileStrengthPsi,
      wireDiameterIn: s.wireDiameterIn ?? input.wireDiameterIn,
      meanCoilDiameterIn: s.meanCoilDiameterIn ?? input.meanCoilDiameterIn,
      activeCoilsNa: s.activeCoilsNa ?? input.activeCoilsNa,
      odIn: s.odIn ?? input.odIn,
      idIn: s.idIn ?? input.idIn,
      thicknessIn: s.thicknessIn ?? input.thicknessIn,
      deflectionIn: s.deflectionIn,
      cycleRateCpm: s.cycleRateCpm,
    });
  };

  const handleMaterialPreset = (name: string) => {
    const mat = SPRING_MATERIAL_PRESETS.find((m) => m.name === name);
    if (!mat) return;
    onChangeInput({
      ...input,
      materialName: mat.name,
      modulusRigidityPsi: mat.modulusRigidityPsi ?? input.modulusRigidityPsi,
      modulusElasticityPsi: mat.modulusElasticityPsi,
      tensileStrengthPsi: mat.tensileStrengthPsi,
    });
  };

  const isHelical =
    input.springType === 'compression' ||
    input.springType === 'extension' ||
    input.springType === 'torsion';
  const isWasher =
    input.springType === 'curved-washer' ||
    input.springType === 'wave-washer' ||
    input.springType === 'belleville-washer';

  return (
    <div className="space-y-5">
      <GuardrailBanner validation={output.validation} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="no-print xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                NSWC-11 Ch. 4 Spring Parameters
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All 8 spring geometries with Table 4-2 / 4-3 presets
              </p>
            </div>
            <span className="font-mono text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-semibold">
              NSWC Ch. 4
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catalogue Spring Preset
            </label>
            <select
              value=""
              onChange={(e) => handleLoadCatalogPreset(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium"
            >
              <option value="" disabled>
                Load sample spring from Catalogue...
              </option>
              {springs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.designation} ({s.subType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Spring Model Type (λ_SP,B)
            </label>
            <select
              value={input.springType}
              onChange={(e) =>
                onChangeInput({ ...input, springType: e.target.value as SpringType })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
            >
              {SPRING_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Spring Material (Tables 4-2 &amp; 4-3)
            </label>
            <select
              value={input.materialName ?? 'Hard Drawn Steel'}
              onChange={(e) => handleMaterialPreset(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              {SPRING_MATERIAL_PRESETS.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name} (TS={(m.tensileStrengthPsi / 1000).toFixed(0)} ksi, EM=
                  {(m.modulusElasticityPsi / 1e6).toFixed(1)} Mpsi)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {input.springType === 'compression' || input.springType === 'extension' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rigidity G_M (psi)
                </label>
                <input
                  type="number"
                  step="100000"
                  value={input.modulusRigidityPsi}
                  onChange={(e) =>
                    onChangeInput({ ...input, modulusRigidityPsi: Number(e.target.value) })
                  }
                  className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Elasticity E_M (psi)
                </label>
                <input
                  type="number"
                  step="500000"
                  value={input.modulusElasticityPsi}
                  onChange={(e) =>
                    onChangeInput({ ...input, modulusElasticityPsi: Number(e.target.value) })
                  }
                  className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tensile Strength T_S (psi)
              </label>
              <input
                type="number"
                step="1000"
                value={input.tensileStrengthPsi}
                onChange={(e) =>
                  onChangeInput({ ...input, tensileStrengthPsi: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            {isHelical ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Wire Dia D_W (in)
                  </label>
                  <input
                    type="number"
                    step="0.005"
                    value={input.wireDiameterIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, wireDiameterIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mean Coil Dia D_C (in)
                  </label>
                  <input
                    type="number"
                    step="0.02"
                    value={input.meanCoilDiameterIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, meanCoilDiameterIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Active Coils N_a
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={input.activeCoilsNa}
                    onChange={(e) =>
                      onChangeInput({ ...input, activeCoilsNa: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                {input.springType === 'torsion' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Rotation θ (rev)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={input.angularDeflectionRev}
                      onChange={(e) =>
                        onChangeInput({
                          ...input,
                          angularDeflectionRev: Number(e.target.value),
                        })
                      }
                      className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Deflection L₁−L₂ (in)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={input.deflectionIn}
                      onChange={(e) =>
                        onChangeInput({ ...input, deflectionIn: Number(e.target.value) })
                      }
                      className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Thickness t (in)
                  </label>
                  <input
                    type="number"
                    step="0.005"
                    value={input.thicknessIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, thicknessIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deflection f (in)
                  </label>
                  <input
                    type="number"
                    step="0.005"
                    value={input.deflectionIn}
                    onChange={(e) =>
                      onChangeInput({ ...input, deflectionIn: Number(e.target.value) })
                    }
                    className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                {isWasher ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Washer OD (in)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={input.odIn}
                      onChange={(e) =>
                        onChangeInput({ ...input, odIn: Number(e.target.value) })
                      }
                      className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Active Length L (in)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={input.lengthIn}
                      onChange={(e) =>
                        onChangeInput({ ...input, lengthIn: Number(e.target.value) })
                      }
                      className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                )}

                {input.springType === 'belleville-washer' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Washer ID (in)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={input.idIn}
                      onChange={(e) =>
                        onChangeInput({ ...input, idIn: Number(e.target.value) })
                      }
                      className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                )}

                {input.springType === 'wave-washer' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Waves N_W (3–8)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      max="12"
                      value={input.numberOfWaves}
                      onChange={(e) =>
                        onChangeInput({ ...input, numberOfWaves: Number(e.target.value) })
                      }
                      className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cycle Rate CR (cpm)
              </label>
              <input
                type="number"
                step="10"
                min="0"
                value={input.cycleRateCpm}
                onChange={(e) =>
                  onChangeInput({ ...input, cycleRateCpm: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Corrosion C_R (≥1.0)
              </label>
              <input
                type="number"
                step="0.1"
                min="1.0"
                value={input.corrosiveFactorCR}
                onChange={(e) =>
                  onChangeInput({ ...input, corrosiveFactorCR: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                QC Process C_M (≥1.0)
              </label>
              <input
                type="number"
                step="0.1"
                min="1.0"
                value={input.manufacturingFactorCM}
                onChange={(e) =>
                  onChangeInput({ ...input, manufacturingFactorCM: Number(e.target.value) })
                }
                className="w-full font-mono rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>
          </div>

          <SaveAndPrintActions onSave={onSaveManual} onPrint={onPrint} />
        </div>

        {/* RIGHT COLUMN */}
        <div className="xl:col-span-7 space-y-5">
          <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Base Rate λ<sub>SP,B</sub>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
                {output.baseFailureRateLambdaB.toFixed(1)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">failures / 10⁶ hr</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Spring λ<sub>SP</sub>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-blue-700 tabular-nums">
                {output.failureRatePerMillionHours.toFixed(3)}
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
                    ? output.impliedMeanHours.toLocaleString('en-US', { maximumFractionDigits: 0 })
                    : output.impliedMeanHours.toFixed(1)
                  : '∞'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">Operating Hours</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {output.springIndexR !== null
                  ? 'Wahl Factor K_W'
                  : output.bellevilleRatioR !== null
                  ? 'Ratio R = OD/ID'
                  : 'Cycle Factor C_CS'}
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
                {output.wahlFactorKW !== null
                  ? output.wahlFactorKW.toFixed(3)
                  : output.bellevilleRatioR !== null
                  ? output.bellevilleRatioR.toFixed(2)
                  : output.factors.CCS.toFixed(3)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 font-mono">
                {output.springIndexR !== null
                  ? `r = ${output.springIndexR.toFixed(2)}`
                  : 'NSWC-11 Ch. 4'}
              </div>
            </div>
          </div>

          <FactorContributionChart
            title="NSWC-11 Ch. 4 Multiplying Factor Profile"
            subtitle="Factors > 1.0× accelerate failure rate relative to nominal baseline (dashed line = 1.0×)"
            data={factorChartData}
          />

          <GlassBoxTraceCard
            title="Glass-Box Spring Calculation Trace (NSWC-11 Ch. 4)"
            steps={output.traceSteps}
            copyHeader={`MECH-RELY Lite — NSWC-11 Spring Trace (${input.designation ?? input.springType})`}
          />
        </div>
      </div>
    </div>
  );
}
