/* =====================================================================
   Decor vectoriel de la grande galerie de Boss Time (perspective) :
   verriere zenithale, corniches dorees, murs canard, tableaux,
   statues sur socles et sol de marbre reflechissant.
   Remplacable par une illustration HD : voir README, section design.
   ===================================================================== */

interface MuseumBackdropProps {
  className?: string;
  /** Affiche les portes dorees de l'ascenseur au fond de la galerie */
  elevator?: boolean;
}

const SKY_COLS = 12;
const SKY_ROWS = 4;

export function MuseumBackdrop({ className = '', elevator = true }: MuseumBackdropProps) {
  return (
    <svg
      className={`museum-backdrop ${className}`}
      viewBox="0 0 1920 640"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bd-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b6a70" />
          <stop offset="1" stopColor="#24454b" />
        </linearGradient>
        <linearGradient id="bd-side-l" x1="0" x2="1">
          <stop offset="0" stopColor="#1f3c42" />
          <stop offset="1" stopColor="#2f585e" />
        </linearGradient>
        <linearGradient id="bd-side-r" x1="1" x2="0">
          <stop offset="0" stopColor="#1f3c42" />
          <stop offset="1" stopColor="#2f585e" />
        </linearGradient>
        <linearGradient id="bd-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9cccb" />
          <stop offset="1" stopColor="#7f9c9c" />
        </linearGradient>
        <linearGradient id="bd-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1d391" />
          <stop offset="1" stopColor="#b88d45" />
        </linearGradient>
        <linearGradient id="bd-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff3cf" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="bd-elevator" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9c6ff" />
          <stop offset="0.5" stopColor="#8f7bd6" />
          <stop offset="1" stopColor="#efe6ff" />
        </linearGradient>
        <linearGradient id="bd-pedestal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c23a66" />
          <stop offset="1" stopColor="#7a1c3a" />
        </linearGradient>
      </defs>

      {/* Plafond et verriere */}
      <rect width="1920" height="140" fill="#1b3237" />
      <polygon points="430,0 1490,0 1330,110 590,110" fill="#fff6dc" />
      {[...Array(SKY_COLS + 1)].map((_, i) => {
        const t = i / SKY_COLS;
        return (
          <line key={`c${i}`} x1={430 + t * 1060} y1="0" x2={590 + t * 740} y2="110" stroke="#d9b874" strokeWidth="3" />
        );
      })}
      {[...Array(SKY_ROWS + 1)].map((_, j) => {
        const t = j / SKY_ROWS;
        return <line key={`r${j}`} x1={430 + t * 160} y1={t * 110} x2={1490 - t * 160} y2={t * 110} stroke="#d9b874" strokeWidth="3" />;
      })}

      {/* Murs lateraux */}
      <polygon points="0,0 430,0 590,110 590,470 0,640" fill="url(#bd-side-l)" />
      <polygon points="1920,0 1490,0 1330,110 1330,470 1920,640" fill="url(#bd-side-r)" />
      {/* Mur du fond */}
      <rect x="590" y="110" width="740" height="360" fill="url(#bd-wall)" />

      {/* Corniches dorees */}
      <polygon points="0,40 430,0 590,110 590,140 380,60 0,120" fill="url(#bd-gold)" />
      <polygon points="1920,40 1490,0 1330,110 1330,140 1540,60 1920,120" fill="url(#bd-gold)" />
      <rect x="590" y="110" width="740" height="30" fill="url(#bd-gold)" />
      <rect x="590" y="140" width="740" height="6" fill="#9c7738" opacity="0.6" />

      {/* Arcades sombres */}
      <path d="M180 520 V150 a70 70 0 0 1 140 0 V490 Z" fill="#163035" />
      <path d="M1740 520 V150 a70 70 0 0 0 -140 0 V490 Z" fill="#163035" />

      {/* Faisceaux lumineux */}
      <polygon points="700,110 860,110 1000,470 560,470" fill="url(#bd-beam)" />
      <polygon points="1060,110 1220,110 1360,470 920,470" fill="url(#bd-beam)" />

      {/* Tableaux du mur du fond */}
      <g>
        <rect x="640" y="190" width="120" height="150" fill="url(#bd-gold)" />
        <rect x="650" y="200" width="100" height="130" fill="#4b3a6b" />
        <circle cx="700" cy="250" r="26" fill="#e9a23b" />
        <path d="M650 330 L700 270 L750 330 Z" fill="#2b2445" />
      </g>
      <g>
        <rect x="1160" y="200" width="130" height="90" fill="url(#bd-gold)" />
        <rect x="1168" y="208" width="114" height="74" fill="#efe4cf" />
        <rect x="1180" y="225" width="40" height="40" fill="#c0392b" />
        <circle cx="1250" cy="245" r="20" fill="#2d6cdf" />
      </g>
      <g>
        <rect x="905" y="160" width="110" height="80" fill="url(#bd-gold)" />
        <rect x="913" y="168" width="94" height="64" fill="#e6dccb" />
        <path d="M945 220 q15 -40 30 0 Z" fill="#3a6f8f" />
      </g>

      {/* Ascenseur dore */}
      {elevator && (
        <g>
          <rect x="880" y="270" width="26" height="200" fill="url(#bd-gold)" />
          <rect x="1014" y="270" width="26" height="200" fill="url(#bd-gold)" />
          <rect x="870" y="256" width="180" height="18" fill="url(#bd-gold)" />
          <rect x="906" y="290" width="108" height="180" fill="#2a2440" />
          <rect x="910" y="296" width="49" height="174" fill="url(#bd-elevator)" opacity="0.85" />
          <rect x="961" y="296" width="49" height="174" fill="url(#bd-elevator)" opacity="0.85" />
          <path d="M922 310 l20 140" stroke="#fff" strokeOpacity="0.5" strokeWidth="4" />
          <path d="M975 310 l20 140" stroke="#fff" strokeOpacity="0.5" strokeWidth="4" />
        </g>
      )}

      {/* Tableaux des murs lateraux */}
      <g>
        <polygon points="250,190 330,170 330,300 250,330" fill="url(#bd-gold)" />
        <polygon points="258,198 322,182 322,292 258,318" fill="#7aa7a2" />
        <polygon points="470,190 545,172 545,360 470,390" fill="url(#bd-gold)" />
        <polygon points="478,198 537,183 537,352 478,378" fill="#5a4d82" />
        <circle cx="508" cy="270" r="18" fill="#2a2445" />
      </g>
      <g>
        <polygon points="1670,170 1760,150 1760,330 1670,350" fill="url(#bd-gold)" />
        <polygon points="1679,180 1751,163 1751,320 1679,338" fill="#e7d8c2" />
        <path d="M1690 300 q30 -90 55 -60 q-10 40 -55 60 Z" fill="#d99b2b" />
        <polygon points="1380,200 1450,186 1450,350 1380,368" fill="url(#bd-gold)" />
        <polygon points="1387,208 1443,196 1443,341 1387,356" fill="#3b3354" />
        <path d="M1395 330 l20 -60 l20 50 Z" fill="#ff7a59" />
      </g>

      {/* Sol de marbre */}
      <polygon points="0,640 590,470 1330,470 1920,640" fill="url(#bd-floor)" />
      <g stroke="#ffffff" strokeOpacity="0.45" fill="none" strokeWidth="2">
        <path d="M200 610 q120 -40 260 -20 t240 -30" />
        <path d="M900 520 q80 30 200 10 t260 40" />
        <path d="M1300 600 q100 -50 260 -30" />
        <path d="M620 560 q60 -10 140 20" />
      </g>
      <rect x="880" y="470" width="160" height="120" fill="#a99ce0" opacity="0.18" />

      {/* Statues et socles */}
      <g>
        {/* Danseuse antique */}
        <rect x="70" y="470" width="190" height="120" rx="6" fill="url(#bd-pedestal)" />
        <rect x="60" y="460" width="210" height="18" rx="4" fill="#d24a76" />
        <path d="M150 460 q-30 -120 -10 -200 q-40 -60 -20 -110 l14 4 q-10 40 22 90 q24 -50 50 -70 l10 10 q-30 30 -40 70 q30 80 10 206 Z" fill="#d8d4e6" />
        <circle cx="160" cy="236" r="16" fill="#e2deef" />
        {/* Vase */}
        <rect x="450" y="500" width="80" height="80" fill="url(#bd-pedestal)" />
        <path d="M470 500 q-20 -40 10 -70 q-6 -14 10 -20 h20 q16 6 10 20 q30 30 10 70 Z" fill="#a47bb8" />
        {/* Colonne brisee */}
        <rect x="660" y="470" width="80" height="70" fill="#7a5a3e" />
        <rect x="676" y="360" width="48" height="110" fill="#f1f0f4" />
        <path d="M676 360 l14 -16 l10 10 l12 -14 l12 20 Z" fill="#f1f0f4" />
        {/* Buste */}
        <rect x="1150" y="470" width="70" height="70" fill="url(#bd-pedestal)" />
        <path d="M1160 470 q0 -40 25 -44 q25 4 25 44 Z" fill="#e8e6ee" />
        <circle cx="1185" cy="410" r="20" fill="#eceaf2" />
        {/* Masque */}
        <rect x="1360" y="500" width="70" height="80" fill="url(#bd-pedestal)" />
        <ellipse cx="1395" cy="470" rx="24" ry="32" fill="#a4683a" />
        <ellipse cx="1386" cy="465" rx="5" ry="3" fill="#2a1a10" />
        <ellipse cx="1404" cy="465" rx="5" ry="3" fill="#2a1a10" />
        {/* Penseur assis */}
        <rect x="1620" y="500" width="230" height="110" rx="6" fill="url(#bd-pedestal)" />
        <rect x="1608" y="488" width="254" height="18" rx="4" fill="#d24a76" />
        <path d="M1660 488 q10 -60 60 -70 q-20 -40 0 -70 q34 -10 40 30 q0 30 -20 40 q50 20 60 70 Z" fill="#b07a3b" />
      </g>

      {/* Reflets des socles */}
      <g opacity="0.16">
        <rect x="70" y="595" width="190" height="45" fill="#c23a66" />
        <rect x="1620" y="612" width="230" height="28" fill="#c23a66" />
      </g>
    </svg>
  );
}
