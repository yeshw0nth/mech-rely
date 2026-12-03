import type { FastenerLoadType } from '../../lib/models/nswc11_fasteners';
import type { GearModelKind } from '../../lib/models/nswc11_gears';
import type { SealCategory } from '../../lib/models/nswc11_seals';
import type { SpringType } from '../../lib/models/nswc11_springs';

export function BearingSchematicSvg({
  kind,
  className = 'w-full h-full max-h-44 text-[#0F172A]',
}: {
  kind: 'ball' | 'roller';
  className?: string;
}) {
  return (
    <svg viewBox="0 0 320 120" className={className} fill="none">
      <rect x="75" y="16" width="130" height="88" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
      <rect x="95" y="38" width="90" height="44" fill="#F0F2F5" stroke="#0F172A" strokeWidth="1.2" />
      {kind === 'ball' ? (
        <>
          <circle cx="140" cy="27" r="8.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.4" />
          <circle cx="140" cy="93" r="8.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.4" />
        </>
      ) : (
        <>
          <rect x="128" y="20" width="24" height="14" rx="2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.4" />
          <rect x="128" y="86" width="24" height="14" rx="2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.4" />
        </>
      )}
      <line x1="40" y1="60" x2="235" y2="60" stroke="#64748B" strokeWidth="1" strokeDasharray="6 3 1.5 3" />
      <line x1="215" y1="16" x2="215" y2="104" stroke="#475569" strokeWidth="1" />
      <line x1="208" y1="16" x2="220" y2="16" stroke="#475569" strokeWidth="1" />
      <line x1="208" y1="104" x2="220" y2="104" stroke="#475569" strokeWidth="1" />
      <text x="223" y="63" fontSize="10" fontFamily="monospace" fill="#0F172A">D (OD)</text>
      <line x1="60" y1="38" x2="60" y2="82" stroke="#475569" strokeWidth="1" />
      <line x1="55" y1="38" x2="72" y2="38" stroke="#475569" strokeWidth="1" />
      <line x1="55" y1="82" x2="72" y2="82" stroke="#475569" strokeWidth="1" />
      <text x="14" y="63" fontSize="10" fontFamily="monospace" fill="#0F172A">d (Bore)</text>
      <line x1="140" y1="2" x2="140" y2="14" stroke="#B91C1C" strokeWidth="1.4" />
      <polygon points="140,16 137,11 143,11" fill="#B91C1C" />
      <text x="148" y="11" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#B91C1C">P / Fᵣ</text>
      <line x1="242" y1="48" x2="224" y2="48" stroke="#1D4ED8" strokeWidth="1.2" />
      <polygon points="222,48 227,45 227,51" fill="#1D4ED8" />
      <text x="246" y="51" fontSize="10" fontFamily="monospace" fill="#1D4ED8">Fₐ, n (RPM)</text>
    </svg>
  );
}

export function SpringSchematicSvg({
  springType,
  className = 'w-full h-full max-h-44',
}: {
  springType: SpringType;
  className?: string;
}) {
  const isWasher =
    springType === 'curved-washer' ||
    springType === 'wave-washer' ||
    springType === 'belleville-washer';
  const isBeam = springType === 'cantilever' || springType === 'beam';

  return (
    <svg viewBox="0 0 320 110" className={className} fill="none">
      {isWasher ? (
        <>
          <circle cx="90" cy="55" r="36" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="90" cy="55" r="16" fill="#F0F2F5" stroke="#0F172A" strokeWidth="1.2" />
          <line x1="40" y1="19" x2="140" y2="19" stroke="#64748B" strokeWidth="0.9" strokeDasharray="3 2" />
          <text x="145" y="23" fontSize="10" fontFamily="monospace" fill="#0F172A">OD</text>
          <text x="145" y="45" fontSize="10" fontFamily="monospace" fill="#0F172A">ID</text>
          <path d="M210 28 L228 36 L228 74 L210 82 Z" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.4" />
          <line x1="205" y1="20" x2="233" y2="20" stroke="#B91C1C" strokeWidth="1.2" />
          <text x="238" y="38" fontSize="10" fontFamily="monospace" fill="#0F172A">t (thick)</text>
          <text x="238" y="60" fontSize="10" fontFamily="monospace" fill="#B91C1C">f (defl)</text>
        </>
      ) : isBeam ? (
        <>
          <rect x="40" y="20" width="14" height="70" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
          <path d="M54 44 Q140 44 215 62 L215 70 Q140 52 54 52 Z" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.3" />
          <line x1="54" y1="26" x2="215" y2="26" stroke="#475569" strokeWidth="1" />
          <text x="120" y="22" fontSize="10" fontFamily="monospace" fill="#0F172A">L (length)</text>
          <line x1="215" y1="44" x2="215" y2="62" stroke="#B91C1C" strokeWidth="1.2" />
          <text x="223" y="57" fontSize="10" fontFamily="monospace" fill="#B91C1C">f (defl)</text>
          <text x="223" y="75" fontSize="10" fontFamily="monospace" fill="#0F172A">t (thick)</text>
        </>
      ) : (
        <>
          <path
            d="M55 30 L72 80 L89 30 L106 80 L123 30 L140 80 L157 30 L174 80 L191 30"
            stroke="#1D4ED8"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="45" y1="55" x2="205" y2="55" stroke="#64748B" strokeWidth="1" strokeDasharray="5 3" />
          <line x1="215" y1="30" x2="215" y2="80" stroke="#475569" strokeWidth="1" />
          <line x1="205" y1="30" x2="220" y2="30" stroke="#475569" strokeWidth="1" />
          <line x1="205" y1="80" x2="220" y2="80" stroke="#475569" strokeWidth="1" />
          <text x="224" y="58" fontSize="10" fontFamily="monospace" fill="#0F172A">Dc (coil)</text>
          <text x="55" y="18" fontSize="10" fontFamily="monospace" fill="#0F172A">Dw (wire) · Na coils</text>
          <line x1="55" y1="96" x2="191" y2="96" stroke="#B91C1C" strokeWidth="1.2" />
          <text x="85" y="106" fontSize="10" fontFamily="monospace" fill="#B91C1C">
            {springType === 'torsion' ? 'θ (rev)' : 'L₁−L₂ (defl)'}
          </text>
        </>
      )}
    </svg>
  );
}

export function SealSchematicSvg({
  category,
  className = 'w-full h-full max-h-44',
}: {
  category: SealCategory;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 320 110" className={className} fill="none">
      <rect x="40" y="18" width="150" height="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
      <rect x="40" y="68" width="150" height="24" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
      {category === 'static-gasket' ? (
        <rect x="102" y="40" width="28" height="28" fill="#1D4ED8" fillOpacity="0.2" stroke="#1D4ED8" strokeWidth="1.4" />
      ) : (
        <circle cx="116" cy="54" r="13" fill="#1D4ED8" fillOpacity="0.2" stroke="#1D4ED8" strokeWidth="1.4" />
      )}
      <line x1="20" y1="54" x2="92" y2="54" stroke="#B91C1C" strokeWidth="1.3" />
      <polygon points="94,54 88,51 88,57" fill="#B91C1C" />
      <text x="16" y="47" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#B91C1C">ΔP</text>
      <text x="200" y="34" fontSize="10" fontFamily="monospace" fill="#0F172A">f (finish)</text>
      <text x="200" y="54" fontSize="10" fontFamily="monospace" fill="#1D4ED8">
        D<tspan dy="2" fontSize="7.5">SL</tspan><tspan dy="-2"> / d, Q</tspan><tspan dy="2" fontSize="7.5">f</tspan>
      </text>
      <text x="200" y="76" fontSize="10" fontFamily="monospace" fill="#0F172A">
        C (stress), T<tspan dy="2" fontSize="7.5">O</tspan>
      </text>
    </svg>
  );
}

export function GearSchematicSvg({
  kind,
  className = 'w-full h-full max-h-44',
}: {
  kind: GearModelKind;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 320 110" className={className} fill="none">
      {kind === 'gear' ? (
        <>
          <circle cx="90" cy="55" r="28" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.4" strokeDasharray="4 2" />
          <circle cx="90" cy="55" r="8" fill="#F0F2F5" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="155" cy="55" r="36" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" strokeDasharray="4 2" />
          <circle cx="155" cy="55" r="10" fill="#F0F2F5" stroke="#0F172A" strokeWidth="1.2" />
          <line x1="118" y1="30" x2="118" y2="80" stroke="#B91C1C" strokeWidth="1.2" />
          <text x="202" y="34" fontSize="10" fontFamily="monospace" fill="#0F172A">
            V<tspan dy="2" fontSize="7.5">o</tspan><tspan dy="-2"> / V</tspan><tspan dy="2" fontSize="7.5">d</tspan><tspan dy="-2"> (RPM)</tspan>
          </text>
          <text x="202" y="54" fontSize="10" fontFamily="monospace" fill="#B91C1C">
            L<tspan dy="2" fontSize="7.5">O</tspan><tspan dy="-2"> / L</tspan><tspan dy="2" fontSize="7.5">D</tspan><tspan dy="-2"> (Load)</tspan>
          </text>
          <text x="202" y="74" fontSize="10" fontFamily="monospace" fill="#1D4ED8">
            A<tspan dy="2" fontSize="7.5">E</tspan><tspan dy="-2"> (Misalign)</tspan>
          </text>
        </>
      ) : (
        <>
          <rect x="45" y="30" width="95" height="50" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="110" y="38" width="85" height="34" fill="#F0F2F5" stroke="#1D4ED8" strokeWidth="1.3" />
          <line x1="30" y1="55" x2="210" y2="55" stroke="#64748B" strokeWidth="1" strokeDasharray="5 3" />
          <text x="206" y="36" fontSize="10" fontFamily="monospace" fill="#0F172A">
            G<tspan dy="2" fontSize="7.5">D</tspan><tspan dy="-2"> (Dia)</tspan>
          </text>
          <text x="206" y="56" fontSize="10" fontFamily="monospace" fill="#1D4ED8">
            G<tspan dy="2" fontSize="7.5">L</tspan><tspan dy="-2"> (Len)</tspan>
          </text>
          <text x="206" y="76" fontSize="10" fontFamily="monospace" fill="#B91C1C">
            G<tspan dy="2" fontSize="7.5">T</tspan><tspan dy="-2"> (Torque), A</tspan><tspan dy="2" fontSize="7.5">E</tspan>
          </text>
        </>
      )}
    </svg>
  );
}

export function FastenerSchematicSvg({
  className = 'w-full h-full max-h-44',
}: {
  loadType?: FastenerLoadType;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 320 116" className={className} fill="none">
      <rect x="65" y="34" width="130" height="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
      <rect x="65" y="56" width="130" height="22" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
      <rect x="115" y="18" width="30" height="16" rx="2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
      <rect x="122" y="34" width="16" height="62" fill="#E2E8F0" stroke="#1D4ED8" strokeWidth="1.4" />
      <line x1="122" y1="78" x2="138" y2="75" stroke="#1D4ED8" strokeWidth="1" />
      <line x1="122" y1="84" x2="138" y2="81" stroke="#1D4ED8" strokeWidth="1" />
      <line x1="122" y1="90" x2="138" y2="87" stroke="#1D4ED8" strokeWidth="1" />
      <rect x="116" y="78" width="28" height="14" rx="1.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
      <line x1="130" y1="8" x2="130" y2="108" stroke="#64748B" strokeWidth="1" strokeDasharray="5 3 1.5 3" />
      <line x1="205" y1="26" x2="205" y2="85" stroke="#475569" strokeWidth="1" />
      <line x1="200" y1="26" x2="210" y2="26" stroke="#475569" strokeWidth="1" />
      <line x1="200" y1="85" x2="210" y2="85" stroke="#475569" strokeWidth="1" />
      <text x="214" y="54" fontSize="10" fontFamily="monospace" fill="#0F172A">
        L<tspan dy="2" fontSize="7.5">E</tspan><tspan dy="-2"> (grip)</tspan>
      </text>
      <text x="214" y="70" fontSize="10" fontFamily="monospace" fill="#1D4ED8">
        d (nom), N (tpi)
      </text>
      <line x1="42" y1="45" x2="62" y2="45" stroke="#B91C1C" strokeWidth="1.4" />
      <polygon points="64,45 58,42 58,48" fill="#B91C1C" />
      <line x1="42" y1="67" x2="62" y2="67" stroke="#B91C1C" strokeWidth="1.4" />
      <polygon points="40,67 46,64 46,70" fill="#B91C1C" />
      <text x="8" y="53" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#B91C1C">Load</text>
      <text x="8" y="66" fontSize="9" fontFamily="monospace" fill="#B91C1C">&amp; Vib</text>
    </svg>
  );
}

export function ShaftSchematicSvg({
  hasGrooves,
  className = 'w-full h-full max-h-44',
}: {
  hasGrooves: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 320 116" className={className} fill="none">
      <path
        d="M42 40 L132 40 Q140 40 144 30 L218 30 L218 86 L144 86 Q140 76 132 76 L42 76 Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.4"
      />
      {hasGrooves && (
        <>
          <rect x="82" y="40" width="12" height="7" fill="#FEF2F2" stroke="#B91C1C" strokeWidth="1.2" />
          <rect x="82" y="69" width="12" height="7" fill="#FEF2F2" stroke="#B91C1C" strokeWidth="1.2" />
        </>
      )}
      <circle cx="141" cy="36" r="5" stroke="#B91C1C" strokeWidth="1.2" strokeDasharray="2 1" />
      <line x1="25" y1="58" x2="235" y2="58" stroke="#64748B" strokeWidth="1" strokeDasharray="6 3 1.5 3" />
      <line x1="30" y1="40" x2="30" y2="76" stroke="#475569" strokeWidth="1" />
      <line x1="26" y1="40" x2="38" y2="40" stroke="#475569" strokeWidth="1" />
      <line x1="26" y1="76" x2="38" y2="76" stroke="#475569" strokeWidth="1" />
      <text x="12" y="61" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0F172A">d</text>
      <line x1="65" y1="14" x2="65" y2="38" stroke="#B91C1C" strokeWidth="1.4" />
      <polygon points="65,40 62,34 68,34" fill="#B91C1C" />
      <text x="72" y="23" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#B91C1C">F (bend)</text>
      <path d="M180 20 A 14 14 0 0 1 196 26" stroke="#1D4ED8" strokeWidth="1.4" />
      <polygon points="198,28 192,26 196,22" fill="#1D4ED8" />
      <text x="200" y="21" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#1D4ED8">T, N</text>
      <text x="226" y="42" fontSize="10" fontFamily="monospace" fill="#0F172A">D (shoulder)</text>
      <text x="226" y="61" fontSize="10" fontFamily="monospace" fill="#B91C1C">
        r (fillet{hasGrooves ? ', h' : ''})
      </text>
      <text x="226" y="80" fontSize="10" fontFamily="monospace" fill="#1D4ED8">
        L<tspan dy="2" fontSize="7.5">1</tspan><tspan dy="-2">, L</tspan><tspan dy="2" fontSize="7.5">2</tspan>
      </text>
    </svg>
  );
}
