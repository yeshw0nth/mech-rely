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
 * Renders a step label like "Basic Rating Life (L_10h)" keeping prose spaced properly
 * while rendering formula tokens with underscores/Greek symbols via KaTeX inline.
 */
export function RichStepLabel({ text }: { text: string }) {
  const parts = text.split(/(\([^)]*(?:_|\\lambda|λ|ν|θ|φ|κ|σ)[^)]*\))/g);
  return (
    <span>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('(') && part.endsWith(')') && /[_λνθφκσ]/.test(part)) {
          const inner = part.slice(1, -1);
          return (
            <span key={idx}>
              (<MathFormula tex={traceStringToLatex(inner)} inline />)
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </span>
  );
}

/**
 * Converts plain-ASCII trace/formula strings from model files
 * (e.g. "L_10 = (20.3 / 3.5)^3", "a_ISO(kappa=1.5, e_C*P_u/P=...)")
 * into valid KaTeX LaTeX with zero raw underscores.
 */
export function traceStringToLatex(raw: string): string {
  // Handle mixed prose lines cleanly
  if (raw.startsWith('Not active')) {
    return String.raw`\text{Not active (static or }<800\text{ rpm / }<600\text{ ft/min)} \Rightarrow C_{PV} = 1.000`;
  }

  let s = raw
    .replace(/=>/g, ' \\Rightarrow ')
    .replace(/<=/g, ' \\le ')
    .replace(/>=/g, ' \\ge ')
    .replace(/\*/g, ' \\cdot ')
    .replace(/×/g, ' \\times ')
    .replace(/·/g, ' \\cdot ')
    .replace(/−/g, '-')
    // Scientific notation like 11.5e6, 7.08e-10, 3.96e5 -> 11.5 \times 10^{6}
    .replace(/(\d+(?:\.\d+)?)[eE]([+-]?\d+)/g, '$1\\times 10^{$2}')
    // Greek words & symbols
    .replace(/\bkappa_eff\b/g, '\\kappa_{\\mathrm{eff}}')
    .replace(/\bkappa\b/g, '\\kappa')
    .replace(/\blambda\b/g, '\\lambda')
    .replace(/\btheta\b/g, '\\theta')
    .replace(/\bphi\b/g, '\\phi')
    .replace(/\bpi\b/g, '\\pi')
    .replace(/λ/g, '\\lambda ')
    .replace(/ν/g, '\\nu ')
    .replace(/θ/g, '\\theta ')
    .replace(/φ/g, '\\phi ')
    .replace(/π/g, '\\pi ')
    .replace(/Δ/g, '\\Delta ')
    .replace(/µin/g, '\\mu\\mathrm{in}')
    .replace(/µm/g, '\\mu\\mathrm{m}')
    .replace(/°F/g, '^\\circ\\mathrm{F}')
    .replace(/°C/g, '^\\circ\\mathrm{C}')
    .replace(/°/g, '^\\circ')
    .replace(/in²/g, '\\mathrm{in}^2')
    .replace(/in³\/min/g, '\\mathrm{in}^3/\\mathrm{min}')
    .replace(/in·lb/g, '\\mathrm{in}\\cdot\\mathrm{lb}');

  // Clean N_(10^6 cycles) or similar parenthesized subscript
  s = s.replace(/([A-Za-z]+)_(\([^)]+\))/g, (_m, base: string, sub: string) => {
    const inner = sub.slice(1, -1).replace(/\bcycles\b/g, '\\mathrm{cyc}');
    return `${base}_{${inner}}`;
  });

  // Subscript ending in Greek command like C_\nu or \nu _L
  s = s.replace(/([A-Za-z\\]+)_\\(nu|lambda|theta|phi|pi|kappa)\s*/g, '$1_{\\$2}');

  // Wrap subscripts like A_10, a_ISO, lambda_SP,B, L_10h, e_C, C_DW
  s = s.replace(/(\\[A-Za-z]+|[A-Za-z]+)_([A-Za-z0-9,]+)/g, (_m, base: string, sub: string) => {
    const cleanSub = sub.length > 2 ? `\\mathrm{${sub}}` : sub;
    return `${base}_{${cleanSub}}`;
  });

  // Handle nested parenthesized exponent: e.g. 2^((T_R - T_O)/18)
  s = s.replace(/\^\(((?:[^()]+|\([^()]*\))+)\)/g, '^{($1)}');
  // Wrap simple exponents like ^-2.36 or ^4.69 or ^10/3
  s = s.replace(/\^(-?[0-9]+(?:\/[0-9]+|\.[0-9]+)?)/g, '^{$1}');

  // Escape percent signs for KaTeX
  s = s.replace(/%/g, '\\%');

  // Wrap known prose/unit words cleanly in \mathrm{...}
  s = s.replace(
    /\b(High-speed\/Mechanical|Standard Grade \/ Axial Load|Axial Load|rolled|cut|axial|bending|torsion-shear|Load|UTS|Grade|normal|high|light|medium|heavy|very-heavy|polished|ground|hot-rolled|machined-cold-drawn|forged|manual override|survival|failures|rev|cpm|cyc|kpsi|psi|if)\b/g,
    (m) => `\\mathrm{${m}}`
  );

  // Clean Table_2 -> Table_{2}, Table 16-5 etc. already safe
  s = s.replace(/\bTable_(\{?\d+\}?)/g, '\\mathrm{Table}_{$1}');

  // Collapse double spaces
  s = s.replace(/\s{2,}/g, ' ').trim();

  return s;
}
