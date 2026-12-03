import katex from 'katex';
import { useMemo } from 'react';

interface MathFormulaProps {
  tex: string;
  inline?: boolean;
  className?: string;
}

export function MathFormula({ tex, inline = true, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: !inline,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex, inline]);

  if (inline) {
    return (
      <span
        className={className}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div
      className={`overflow-x-auto ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * Converts plain-ASCII trace/formula strings from untouched model files
 * (e.g. "L_10 = (20.3 / 3.5)^3", "a_ISO(kappa=1.5, e_C*P_u/P=...)")
 * into valid KaTeX LaTeX with zero raw underscores.
 */
export function traceStringToLatex(raw: string): string {
  // Handle simple non-math prose strings safely
  let s = raw
    .replace(/=>/g, '\\Rightarrow ')
    .replace(/<=/g, '\\le ')
    .replace(/>=/g, '\\ge ')
    .replace(/\*/g, '\\cdot ')
    .replace(/×/g, '\\times ')
    .replace(/·/g, '\\cdot ')
    .replace(/−/g, '-')
    // Greek words & symbols
    .replace(/\bkappa_eff\b/g, '\\kappa_{\\mathrm{eff}}')
    .replace(/\bkappa\b/g, '\\kappa')
    .replace(/\blambda\b/g, '\\lambda')
    .replace(/\btheta\b/g, '\\theta')
    .replace(/\bphi\b/g, '\\phi')
    .replace(/\bpi\b/g, '\\pi')
    .replace(/λ/g, '\\lambda')
    .replace(/ν/g, '\\nu')
    .replace(/θ/g, '\\theta')
    .replace(/φ/g, '\\phi')
    .replace(/π/g, '\\pi')
    .replace(/µin/g, '\\mu\\mathrm{in}')
    .replace(/µm/g, '\\mu\\mathrm{m}')
    .replace(/°F/g, '^\\circ\\mathrm{F}')
    .replace(/°C/g, '^\\circ\\mathrm{C}')
    .replace(/°/g, '^\\circ');

  // Wrap subscripts like A_10, a_ISO, lambda_SP,B, L_10h, e_C, C_DW
  s = s.replace(/([A-Za-z\\]+)_([A-Za-z0-9,]+)/g, (_m, base: string, sub: string) => {
    const cleanSub = sub.length > 2 ? `\\mathrm{${sub}}` : sub;
    return `${base}_{${cleanSub}}`;
  });

  // Wrap multi-char exponents like ^(10/3) or ^-2.36 or ^4.69
  s = s.replace(/\^\(([^)]+)\)/g, '^{($1)}');
  s = s.replace(/\^(-?[0-9.]+)/g, '^{$1}');

  // Escape percent signs for KaTeX
  s = s.replace(/%/g, '\\%');

  // Wrap common unit/label prose tokens in \mathrm if not already
  s = s.replace(/\b(million rev|manual override|survival|Table_2|Table_{2})\b/g, (m) =>
    `\\mathrm{${m.replace(/_/g, ' ')}}`
  );

  // Guard against any remaining stray underscore inside text
  s = s.replace(/([0-9A-Za-z])_([0-9A-Za-z])/g, '$1_{$2}');

  return s;
}
