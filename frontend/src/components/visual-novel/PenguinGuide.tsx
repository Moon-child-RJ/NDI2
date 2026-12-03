import type { PenguinConfig, PenguinExpression } from '../../types/museum';
import { shade } from '../../utils/color';

/* =====================================================================
   Tux-46, conservateur en chef. SVG multi-couches :
   chaque partie est un groupe <g id="..."> isole (feet, body, wings,
   belly, face, eyes, brows, beak, cheeks, accessory, headwear) pour
   pouvoir etre retouchee ou remplacee par une illustration externe.
   ===================================================================== */

interface PenguinGuideProps {
  config: PenguinConfig;
  expression?: PenguinExpression;
  size?: number;
  className?: string;
  /** Prefixe des identifiants de groupes (evite les doublons d'id dans la page) */
  idPrefix?: string;
  title?: string;
}

const BEAK = '#f2a03d';
const FEET = '#e8892f';

function Eyes({ expression }: { expression: PenguinExpression }) {
  if (expression === 'glitched') {
    const spiral = 'M0 0 m-1 0 a1 1 0 1 1 2 0 a2 2 0 1 1 -4 0 a3 3 0 1 1 6 0 a4 4 0 1 1 -8 0 a5 5 0 1 1 10 0';
    return (
      <>
        <g transform="translate(80 92)">
          <circle r="13" fill="#fff" />
          <path className="penguin__spiral" d={spiral} fill="none" stroke="#ff2e88" strokeWidth="2" />
        </g>
        <g transform="translate(120 92)">
          <circle r="13" fill="#fff" />
          <path className="penguin__spiral" d={spiral} fill="none" stroke="#5ee7ff" strokeWidth="2" />
        </g>
      </>
    );
  }
  if (expression === 'happy') {
    return (
      <g fill="none" stroke="#14161f" strokeWidth="4.5" strokeLinecap="round">
        <path d="M70 95 q10 -12 20 0" />
        <path d="M110 95 q10 -12 20 0" />
      </g>
    );
  }
  const pupilY = expression === 'worried' ? 96 : 94;
  const lid = expression === 'proud';
  return (
    <>
      <ellipse cx="80" cy="92" rx="11" ry="13" fill="#fff" />
      <ellipse cx="120" cy="92" rx="11" ry="13" fill="#fff" />
      <circle cx="82" cy={pupilY} r="5.5" fill="#14161f" />
      <circle cx="118" cy={pupilY} r="5.5" fill="#14161f" />
      <circle cx="84" cy={pupilY - 2} r="1.8" fill="#fff" />
      <circle cx="120" cy={pupilY - 2} r="1.8" fill="#fff" />
      {lid && (
        <g fill="currentColor">
          <path d="M68 86 q12 -10 24 0 v-6 h-24 Z" />
          <path d="M108 86 q12 -10 24 0 v-6 h-24 Z" />
        </g>
      )}
    </>
  );
}

function Brows({ expression }: { expression: PenguinExpression }) {
  const common = { fill: 'none', stroke: '#14161f', strokeWidth: 3.5, strokeLinecap: 'round' as const };
  switch (expression) {
    case 'worried':
      return (
        <g {...common}>
          <path d="M70 76 l18 -6" />
          <path d="M130 76 l-18 -6" />
        </g>
      );
    case 'proud':
      return (
        <g {...common}>
          <path d="M70 72 q10 -6 20 -2" />
          <path d="M110 70 q10 -4 20 2" />
        </g>
      );
    case 'glitched':
      return (
        <g {...common} stroke="#ff2e88">
          <path d="M68 74 l22 4" />
          <path d="M110 70 l22 -4" />
        </g>
      );
    default:
      return null;
  }
}

function Beak({ expression }: { expression: PenguinExpression }) {
  if (expression === 'happy' || expression === 'glitched') {
    return (
      <>
        <path d="M86 108 q14 -6 28 0 q-14 8 -28 0 Z" fill={BEAK} />
        <path d="M90 112 q10 14 20 0 Z" fill={shade(BEAK, -0.25)} />
      </>
    );
  }
  if (expression === 'worried') {
    return <path d="M88 110 q12 -6 24 0 q-12 10 -24 0 Z" fill={BEAK} />;
  }
  return <path d="M86 108 q14 -8 28 0 l-14 12 Z" fill={BEAK} />;
}

function Headwear({ kind, plumage, gradId }: { kind: PenguinConfig['headwear']; plumage: string; gradId: string }) {
  switch (kind) {
    case 'monocle':
      return (
        <>
          <circle cx="120" cy="92" r="16" fill="rgba(255,255,255,0.12)" stroke="#d8b46a" strokeWidth="3.5" />
          <path d="M134 100 q14 30 4 60" fill="none" stroke="#d8b46a" strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M56 50 h88 l-8 -26 h-72 Z" fill="#14161f" />
          <rect x="44" y="48" width="112" height="8" rx="4" fill="#14161f" />
          <rect x="64" y="40" width="72" height="6" fill="#d8b46a" />
        </>
      );
    case 'vr2035':
      return (
        <>
          <path d="M44 74 q56 -14 112 0" fill="none" stroke="#2a3350" strokeWidth="8" strokeLinecap="round" />
          <rect x="60" y="78" width="80" height="28" rx="12" fill="#0f1a2c" stroke="#5ee7ff" strokeWidth="2.5" />
          <rect x="66" y="84" width="68" height="16" rx="8" fill={`url(#${gradId})`} opacity="0.9" />
          <path d="M70 90 h60" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.5" />
          <circle cx="146" cy="92" r="3" fill="#5ee7ff" />
          <defs>
            <linearGradient id={gradId} x1="0" x2="1">
              <stop offset="0" stopColor="#5ee7ff" />
              <stop offset="1" stopColor="#a77bff" />
            </linearGradient>
          </defs>
        </>
      );
    case 'cap2006':
      return (
        <>
          <path d="M50 66 q50 -60 100 0 Z" fill="#c2413b" />
          <path d="M50 66 q50 -60 100 0" fill="none" stroke={shade('#c2413b', -0.3)} strokeWidth="2" />
          <path d="M96 66 q-40 4 -62 14 q30 -18 66 -14 Z" fill={shade('#c2413b', -0.25)} />
          <circle cx="100" cy="22" r="4" fill={shade('#c2413b', -0.3)} />
          <text x="112" y="56" fontSize="13" fontFamily="Inter, sans-serif" fontWeight="700" fill="#f3ecdd">
            06
          </text>
        </>
      );
    default:
      return <path d="M86 30 q14 -14 28 0" fill="none" stroke={shade(plumage, -0.35)} strokeWidth="4" strokeLinecap="round" />;
  }
}

function Accessory({ kind }: { kind: PenguinConfig['accessory'] }) {
  switch (kind) {
    case 'bowtie':
      return (
        <>
          <path d="M100 136 l-22 -12 v24 Z" fill="#d8b46a" />
          <path d="M100 136 l22 -12 v24 Z" fill="#d8b46a" />
          <rect x="94" y="130" width="12" height="12" rx="3" fill="#b8975a" />
        </>
      );
    case 'ecoscarf':
      return (
        <>
          <path d="M52 124 q48 22 96 0 v14 q-48 22 -96 0 Z" fill="#3f9b63" />
          <path d="M126 134 l10 44 l-18 -2 l-4 -38 Z" fill="#358454" />
          <path d="M70 132 q6 -8 12 0 q-6 6 -12 0 Z M100 138 q6 -8 12 0 q-6 6 -12 0 Z" fill="#bde8b0" />
        </>
      );
    case 'holobadge':
      return (
        <>
          <path d="M126 150 l12 -7 l12 7 v14 l-12 7 l-12 -7 Z" fill="rgba(94,231,255,0.25)" stroke="#5ee7ff" strokeWidth="2" />
          <path d="M132 157 l6 5 l8 -10" fill="none" stroke="#5ee7ff" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    default:
      return null;
  }
}

export function PenguinGuide({
  config,
  expression = 'neutral',
  size = 160,
  className = '',
  idPrefix = 'tux-',
  title = 'Tux-46, le pingouin conservateur',
}: PenguinGuideProps) {
  const plumage = config.plumage;
  const belly = config.belly ?? '#f3ecdd';
  const glitched = expression === 'glitched';

  return (
    <svg
      viewBox="0 0 200 240"
      width={size}
      height={(size * 240) / 200}
      className={`penguin ${glitched ? 'penguin--glitched' : ''} ${className}`}
      role="img"
      aria-label={title}
      style={{ color: plumage, overflow: 'visible' }}
    >
      <title>{title}</title>
      <g id={`${idPrefix}shadow`}>
        <ellipse cx="100" cy="232" rx="58" ry="7" fill="rgba(0,0,0,0.35)" />
      </g>
      <g id={`${idPrefix}feet`}>
        <ellipse cx="76" cy="224" rx="20" ry="8" fill={FEET} />
        <ellipse cx="124" cy="224" rx="20" ry="8" fill={FEET} />
      </g>
      <g id={`${idPrefix}wings`}>
        <ellipse cx="38" cy="150" rx="16" ry="48" transform="rotate(16 38 150)" fill={shade(plumage, -0.25)} />
        <ellipse cx="162" cy="150" rx="16" ry="48" transform="rotate(-16 162 150)" fill={shade(plumage, -0.25)} />
      </g>
      <g id={`${idPrefix}body`}>
        <ellipse cx="100" cy="138" rx="68" ry="88" fill={plumage} />
        <ellipse cx="80" cy="90" rx="30" ry="40" fill={shade(plumage, 0.08)} opacity="0.5" />
      </g>
      <g id={`${idPrefix}belly`}>
        <ellipse cx="100" cy="160" rx="46" ry="62" fill={belly} />
      </g>
      <g id={`${idPrefix}face`}>
        <path d="M58 98 q0 -42 42 -42 q42 0 42 42 q0 26 -42 26 q-42 0 -42 -26 Z" fill={belly} />
      </g>
      <g id={`${idPrefix}cheeks`} opacity={expression === 'happy' || expression === 'proud' ? 0.6 : 0}>
        <ellipse cx="66" cy="110" rx="8" ry="4" fill="#ff8fa3" />
        <ellipse cx="134" cy="110" rx="8" ry="4" fill="#ff8fa3" />
      </g>
      <g id={`${idPrefix}eyes`}>
        <Eyes expression={expression} />
      </g>
      <g id={`${idPrefix}brows`}>
        <Brows expression={expression} />
      </g>
      <g id={`${idPrefix}beak`}>
        <Beak expression={expression} />
      </g>
      <g id={`${idPrefix}accessory`}>
        <Accessory kind={config.accessory} />
      </g>
      <g id={`${idPrefix}headwear`}>
        <Headwear kind={config.headwear} plumage={plumage} gradId={`${idPrefix}vr-visor`} />
      </g>
    </svg>
  );
}
