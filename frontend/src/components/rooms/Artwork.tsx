import type { ReactNode } from 'react';
import type { ArtworkKind } from '../../data/galleryData';

/* =====================================================================
   Oeuvres des salles : une illustration vectorielle par invention.
   Style "affiche de musee" : trait encre, aplats de la couleur d'accent
   de la salle, fond papier. Tout est en SVG pour rester net a toutes
   les tailles (tableau au mur, vitrine, grande vue).
   ===================================================================== */

const INK = '#1d1d1f';

function art(kind: ArtworkKind, a: string): ReactNode {
  const s = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const f = { fill: a };
  switch (kind) {
    /* ---- Etage 1 ---- */
    case 'wiki':
      return (
        <>
          <circle cx="60" cy="60" r="38" {...f} opacity="0.25" />
          <circle cx="60" cy="60" r="38" {...s} />
          <path d="M26 48h68M26 72h68M60 22c-16 18-16 58 0 76M60 22c16 18 16 58 0 76" {...s} strokeWidth={3} />
          <path d="M44 52l6 18 10-14 10 14 6-18" {...s} stroke={a} strokeWidth={5} />
        </>
      );
    case 'arduino':
      return (
        <>
          <rect x="20" y="30" width="80" height="60" rx="6" {...f} />
          <rect x="20" y="30" width="80" height="60" rx="6" {...s} />
          <rect x="46" y="50" width="28" height="20" fill={INK} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={30 + i * 11} y="34" width="6" height="8" fill={INK} />
          ))}
          <circle cx="32" cy="78" r="4" fill="#fff" />
          <path d="M10 50h10M10 66h10" {...s} />
        </>
      );
    case 'printer3d':
      return (
        <>
          <path d="M22 20v80M98 20v80M22 26h76" {...s} />
          <path d="M52 26v18l8 8 8-8V26" {...s} />
          <path d="M44 92c0-14 8-26 16-26s16 12 16 26z" {...f} />
          <path d="M42 92h36M46 84h28M50 76h20" {...s} strokeWidth={3} />
          <path d="M16 100h88" {...s} />
        </>
      );
    case 'git':
      return (
        <>
          <path d="M36 20v80M36 44c0 16 48 8 48 28v4M36 84c20 0 48-4 48-8" {...s} />
          <circle cx="36" cy="28" r="9" {...f} stroke={INK} strokeWidth={4} />
          <circle cx="36" cy="92" r="9" {...f} stroke={INK} strokeWidth={4} />
          <circle cx="84" cy="64" r="9" fill="#fff" stroke={INK} strokeWidth={4} />
        </>
      );
    case 'smartphone':
      return (
        <>
          <rect x="36" y="12" width="48" height="96" rx="12" fill={INK} />
          <rect x="40" y="22" width="40" height="72" rx="4" {...f} />
          <circle cx="60" cy="100" r="4" fill="#666" />
          {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={44 + c * 12} y={28 + r * 13} width="8" height="8" rx="2" fill="#fff" opacity="0.9" />))}
        </>
      );
    case 'apps':
      return (
        <>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect key={`${r}${c}`} x={18 + c * 30} y={18 + r * 30} width="24" height="24" rx="7" fill={(r + c) % 2 ? a : INK} opacity={(r + c) % 3 === 0 ? 1 : 0.8} />
            )),
          )}
        </>
      );
    case 'gps':
      return (
        <>
          <path d="M14 30l30-10 32 10 30-10v70l-30 10-32-10-30 10z" fill="#fff" {...s} />
          <path d="M44 20v70M76 30v70" {...s} strokeWidth={2} />
          <path d="M60 78s-16-16-16-28a16 16 0 0132 0c0 12-16 28-16 28z" {...f} stroke={INK} strokeWidth={4} />
          <circle cx="60" cy="50" r="5" fill="#fff" />
        </>
      );
    case 'touch':
      return (
        <>
          <circle cx="56" cy="36" r="18" {...s} stroke={a} strokeWidth={3} />
          <circle cx="56" cy="36" r="28" {...s} stroke={a} strokeWidth={2} opacity="0.5" />
          <path d="M52 36v38l-10-8c-6-4-12 2-8 8l18 22h30l6-30c1-6-4-9-8-8l-14 2V36c0-8-14-8-14 0z" fill="#fff" {...s} />
        </>
      );
    case 'html':
      return (
        <>
          <rect x="14" y="20" width="92" height="80" rx="8" fill="#fff" {...s} />
          <path d="M14 36h92" {...s} />
          <circle cx="24" cy="28" r="3" fill={a} />
          <path d="M44 56l-12 12 12 12M76 56l12 12-12 12M66 52l-12 32" {...s} stroke={a} strokeWidth={5} />
        </>
      );
    case 'responsive':
      return (
        <>
          <rect x="10" y="22" width="68" height="48" rx="4" fill="#fff" {...s} />
          <path d="M30 84h28M44 70v14" {...s} />
          <rect x="70" y="44" width="30" height="46" rx="4" {...f} stroke={INK} strokeWidth={4} />
          <rect x="88" y="66" width="18" height="30" rx="4" fill={INK} />
        </>
      );
    case 'wikidata':
      return (
        <>
          {[20, 30, 40, 50, 60, 70, 80, 90].map((x, i) => (
            <rect key={x} x={x} y={i % 2 ? 26 : 20} width={i % 3 === 0 ? 6 : 4} height={i % 2 ? 74 : 80} fill={i % 3 === 1 ? a : INK} />
          ))}
          <path d="M14 104h92" {...s} />
        </>
      );
    case 'mooc':
      return (
        <>
          <rect x="16" y="26" width="88" height="58" rx="6" fill="#fff" {...s} />
          <path d="M52 42v26l22-13z" {...f} stroke={INK} strokeWidth={3} />
          <path d="M60 84v12M40 98h40" {...s} />
          <path d="M44 16l16-8 16 8-16 8z" fill={INK} />
        </>
      );
    case 'keyboard':
      return (
        <>
          <rect x="10" y="40" width="100" height="44" rx="6" fill="#fff" {...s} />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4, 5, 6].map((c) => <rect key={`${r}${c}`} x={17 + c * 13} y={46 + r * 11} width="9" height="7" rx="1.5" fill={r === 2 && c > 1 && c < 5 ? a : INK} opacity="0.85" />),
          )}
          <path d="M60 40V24c0-8 14-8 14-16" {...s} strokeWidth={3} />
        </>
      );
    case 'voice':
      return (
        <>
          <rect x="46" y="14" width="28" height="52" rx="14" {...f} stroke={INK} strokeWidth={4} />
          <path d="M34 54c0 16 12 26 26 26s26-10 26-26M60 80v18M44 100h32" {...s} />
          <path d="M18 40v14M10 44v6M102 40v14M110 44v6" {...s} stroke={a} />
        </>
      );
    case 'vr':
      return (
        <>
          <path d="M14 44c0-8 6-12 14-12h64c8 0 14 4 14 12v24c0 8-6 12-14 12H76l-8-10h-16l-8 10H28c-8 0-14-4-14-12z" {...f} stroke={INK} strokeWidth={4} />
          <circle cx="40" cy="56" r="10" fill={INK} />
          <circle cx="80" cy="56" r="10" fill={INK} />
          <path d="M14 50H6M114 50h-8" {...s} />
        </>
      );
    case 'neural':
      return (
        <>
          {[
            [24, 30], [24, 60], [24, 90], [60, 44], [60, 76], [96, 60],
          ].map(([x, y], i, arr) =>
            arr.slice(i + 1).filter(([x2]) => x2 > x).map(([x2, y2]) => <line key={`${i}-${x2}-${y2}`} x1={x} y1={y} x2={x2} y2={y2} stroke={INK} strokeWidth="2" opacity="0.6" />),
          )}
          {[[24, 30], [24, 60], [24, 90], [60, 44], [60, 76], [96, 60]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="8" fill={i === 5 ? a : '#fff'} stroke={INK} strokeWidth="3" />
          ))}
        </>
      );
    case 'sensor':
      return (
        <>
          <rect x="40" y="50" width="40" height="50" rx="6" fill="#fff" {...s} />
          <circle cx="60" cy="74" r="9" {...f} />
          <path d="M42 36a26 26 0 0136 0M32 26a40 40 0 0156 0M52 44a12 12 0 0116 0" {...s} stroke={a} />
        </>
      );
    case 'satellite':
      return (
        <>
          <rect x="48" y="48" width="24" height="24" rx="3" fill="#fff" {...s} transform="rotate(45 60 60)" />
          <rect x="14" y="52" width="28" height="16" {...f} stroke={INK} strokeWidth={3} transform="rotate(45 60 60)" />
          <rect x="78" y="52" width="28" height="16" {...f} stroke={INK} strokeWidth={3} transform="rotate(45 60 60)" />
          <path d="M84 84c8 0 14 6 14 14M84 92c4 0 6 2 6 6" {...s} stroke={a} />
        </>
      );
    case 'twin':
      return (
        <>
          <path d="M14 90h40V54L34 40 14 54z" fill="#fff" {...s} />
          <path d="M66 90h40V54L86 40 66 54z" fill="none" stroke={a} strokeWidth="4" strokeDasharray="6 5" />
          <path d="M54 70h12" {...s} strokeDasharray="3 4" />
          <rect x="26" y="66" width="10" height="24" fill={INK} />
        </>
      );
    case 'chip':
      return (
        <>
          <rect x="34" y="34" width="52" height="52" rx="6" fill={INK} />
          <rect x="46" y="46" width="28" height="28" rx="3" {...f} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} stroke={INK} strokeWidth="4" strokeLinecap="round">
              <line x1={42 + i * 12} y1="20" x2={42 + i * 12} y2="34" />
              <line x1={42 + i * 12} y1="86" x2={42 + i * 12} y2="100" />
              <line x1="20" y1={42 + i * 12} x2="34" y2={42 + i * 12} />
              <line x1="86" y1={42 + i * 12} x2="100" y2={42 + i * 12} />
            </g>
          ))}
        </>
      );
    case 'cargo-bike':
      return (
        <>
          <circle cx="26" cy="82" r="16" {...s} />
          <circle cx="94" cy="82" r="16" {...s} />
          <rect x="16" y="46" width="36" height="22" rx="3" {...f} stroke={INK} strokeWidth={4} />
          <path d="M26 82l26-14h22l20 14M74 68l-6-24h-8M60 44h14" {...s} />
        </>
      );
    case 'water-filter':
      return (
        <>
          <path d="M34 20h52l-8 64H42z" fill="#fff" {...s} />
          <path d="M38 52h44" {...s} strokeWidth={3} />
          <path d="M40 60h40l-3 24H43z" {...f} opacity="0.6" />
          <path d="M60 92c-6 8-6 12 0 14 6-2 6-6 0-14z" {...f} stroke={INK} strokeWidth={3} />
        </>
      );
    case 'repair':
      return (
        <>
          <path d="M30 90l40-40M70 50c-6-12 4-26 18-24l-10 10 6 8 10-6c2 14-12 22-24 12" {...s} />
          <path d="M26 30l30 30" {...s} stroke={a} strokeWidth={8} />
          <rect x="16" y="20" width="16" height="16" rx="3" fill={INK} transform="rotate(45 24 28)" />
        </>
      );
    case 'lamp':
      return (
        <>
          <path d="M60 14a26 26 0 00-14 48v12h28V62a26 26 0 00-14-48z" {...f} stroke={INK} strokeWidth={4} />
          <path d="M48 84h24M50 94h20M54 104h12" {...s} />
          <path d="M60 36v24M52 48l8 12 8-12" {...s} strokeWidth={3} />
        </>
      );
    case 'tree':
      return (
        <>
          <circle cx="60" cy="44" r="30" {...f} />
          <circle cx="42" cy="56" r="18" {...f} opacity="0.8" />
          <circle cx="80" cy="58" r="16" {...f} opacity="0.8" />
          <path d="M60 104V58M60 74l-12-10M60 68l12-12" {...s} />
          <path d="M30 104h60" {...s} />
        </>
      );
    case 'roof-garden':
      return (
        <>
          <path d="M16 100V54h88v46z" fill="#fff" {...s} />
          <path d="M10 54h100" {...s} />
          {[24, 44, 64, 84].map((x) => (
            <path key={x} d={`M${x} 54c0-12 6-18 12-18-2 8-6 12-12 18z`} {...f} stroke={INK} strokeWidth={2} />
          ))}
          <rect x="30" y="70" width="14" height="14" fill={INK} />
          <rect x="70" y="70" width="14" height="14" fill={INK} />
        </>
      );
    case 'schoolyard':
      return (
        <>
          <path d="M10 94h100" {...s} />
          <path d="M30 94V70M86 94V64" {...s} />
          <circle cx="30" cy="58" r="16" {...f} />
          <circle cx="86" cy="50" r="20" {...f} />
          <path d="M50 94l6-18h8l6 18M54 70v-6a4 4 0 018 0v6" {...s} strokeWidth={3} />
          <circle cx="60" cy="58" r="5" fill={INK} />
        </>
      );
    case 'bee':
      return (
        <>
          <ellipse cx="60" cy="66" rx="26" ry="20" {...f} stroke={INK} strokeWidth={4} />
          <path d="M52 47v38M66 47v38" {...s} strokeWidth={6} />
          <path d="M44 48c-12-20-30-10-20 4M74 48c12-20 30-10 20 4" fill="#fff" {...s} strokeWidth={3} />
          <path d="M86 66l10 0" {...s} />
        </>
      );
    /* ---- Etage 2 ---- */
    case 'vaccine':
      return (
        <>
          <path d="M30 90l44-44 14 14-44 44H30z" fill="#fff" {...s} />
          <path d="M44 76l14 14M54 66l8 8M64 56l8 8" {...s} strokeWidth={3} />
          <path d="M80 40l12-12M86 34l10 10M74 58l-12-12" {...s} />
          <path d="M40 80l14-14 10 10-14 14z" {...f} />
        </>
      );
    case 'laptop':
      return (
        <>
          <rect x="24" y="28" width="72" height="50" rx="5" fill={INK} />
          <rect x="30" y="34" width="60" height="38" {...f} />
          <path d="M12 86h96l-8 8H20z" fill="#fff" {...s} />
          <path d="M40 46h24M40 56h36" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'battery':
      return (
        <>
          <rect x="28" y="24" width="64" height="80" rx="10" fill="#fff" {...s} />
          <rect x="48" y="14" width="24" height="10" rx="3" fill={INK} />
          <rect x="36" y="56" width="48" height="40" rx="5" {...f} />
          <path d="M64 34l-12 22h14l-10 20" {...s} />
        </>
      );
    case 'telescope':
      return (
        <>
          <path d="M18 60l70-30 8 18-70 30z" {...f} stroke={INK} strokeWidth={4} />
          <path d="M54 62l-16 40M60 60l18 42" {...s} />
          <circle cx="96" cy="20" r="4" fill={INK} />
          <path d="M84 12l2 6M104 32l-6-2" {...s} strokeWidth={3} />
        </>
      );
    case 'turbine':
      return (
        <>
          <path d="M60 60V108" {...s} strokeWidth={6} />
          <circle cx="60" cy="54" r="7" fill={INK} />
          {[0, 120, 240].map((r) => (
            <path key={r} d="M60 54c-6-14-4-36 0-42 4 6 6 28 0 42z" {...f} stroke={INK} strokeWidth={3} transform={`rotate(${r} 60 54)`} />
          ))}
          <path d="M20 108h80" {...s} />
        </>
      );
    case 'river':
      return (
        <>
          <path d="M10 40c20-10 30 10 50 0s30-10 50 0M10 62c20-10 30 10 50 0s30-10 50 0M10 84c20-10 30 10 50 0s30-10 50 0" {...s} stroke={a} strokeWidth={6} />
          <path d="M10 40c20-10 30 10 50 0s30-10 50 0" {...s} strokeWidth={2} />
        </>
      );
    case 'fish':
      return (
        <>
          <path d="M20 60c20-26 56-26 72 0-16 26-52 26-72 0z" {...f} stroke={INK} strokeWidth={4} />
          <path d="M92 60l16-14v28z" fill={INK} />
          <circle cx="40" cy="56" r="4" fill={INK} />
          <path d="M14 100h92M24 92c6-6 12-6 18 0" {...s} strokeWidth={3} />
        </>
      );
    case 'tidal':
      return (
        <>
          <path d="M10 46c16-12 34-12 50 0s34 12 50 0v62H10z" {...f} opacity="0.55" />
          <circle cx="60" cy="74" r="20" fill="#fff" {...s} />
          <path d="M60 54v40M40 74h40M46 60l28 28M74 60L46 88" {...s} strokeWidth={3} />
          <path d="M60 14v26" {...s} />
        </>
      );
    case 'speaker':
      return (
        <>
          <rect x="28" y="12" width="64" height="96" rx="8" fill={INK} />
          <circle cx="60" cy="40" r="12" fill={a} />
          <circle cx="60" cy="78" r="20" fill={a} />
          <circle cx="60" cy="78" r="7" fill={INK} />
        </>
      );
    case 'vinyl':
      return (
        <>
          <circle cx="60" cy="60" r="46" fill={INK} />
          <circle cx="60" cy="60" r="34" fill="none" stroke="#444" strokeWidth="2" />
          <circle cx="60" cy="60" r="24" fill="none" stroke="#444" strokeWidth="2" />
          <circle cx="60" cy="60" r="14" fill={a} />
          <circle cx="60" cy="60" r="3" fill="#fff" />
        </>
      );
    case 'flyer':
      return (
        <>
          <rect x="26" y="12" width="68" height="96" rx="3" fill="#fff" {...s} transform="rotate(-6 60 60)" />
          <path d="M40 30l40 0M40 42h28" {...s} transform="rotate(-6 60 60)" />
          <circle cx="60" cy="74" r="18" {...f} transform="rotate(-6 60 60)" />
          <path d="M54 66v16l14-8z" fill={INK} transform="rotate(-6 60 60)" />
        </>
      );
    case 'headphones':
      return (
        <>
          <path d="M24 72V60a36 36 0 0172 0v12" {...s} strokeWidth={6} />
          <rect x="16" y="66" width="20" height="34" rx="8" {...f} stroke={INK} strokeWidth={4} />
          <rect x="84" y="66" width="20" height="34" rx="8" {...f} stroke={INK} strokeWidth={4} />
        </>
      );
    /* ---- Etage 3 ---- */
    case 'tokamak':
      return (
        <>
          <ellipse cx="60" cy="60" rx="46" ry="30" {...f} opacity="0.35" />
          <ellipse cx="60" cy="60" rx="46" ry="30" {...s} />
          <ellipse cx="60" cy="60" rx="20" ry="10" fill="#fff" {...s} />
          <path d="M24 46c10 10 62 10 72 0M24 74c10-10 62-10 72 0" {...s} stroke={a} strokeWidth={3} />
        </>
      );
    case 'magnet':
      return (
        <>
          <path d="M30 20h20v44a10 10 0 0020 0V20h20v44a30 30 0 01-60 0z" fill="#fff" {...s} />
          <rect x="30" y="20" width="20" height="16" {...f} />
          <rect x="70" y="20" width="20" height="16" fill={INK} />
          <path d="M22 108c10-8 66-8 76 0" {...s} stroke={a} strokeDasharray="4 6" />
        </>
      );
    case 'sun':
      return (
        <>
          <circle cx="60" cy="60" r="24" {...f} stroke={INK} strokeWidth={4} />
          {[...Array(12)].map((_, i) => (
            <line key={i} x1="60" y1="20" x2="60" y2="28" stroke={INK} strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 30} 60 60)`} />
          ))}
          <path d="M52 56h0M68 56h0M52 68c4 4 12 4 16 0" {...s} />
        </>
      );
    case 'power-grid':
      return (
        <>
          <path d="M30 108l12-84h8l12 84M36 64h20M40 40h12" {...s} />
          <path d="M70 108l10-60h6l10 60" {...s} />
          <path d="M14 30c20 10 40 10 30 10M46 30c14 10 30 16 38 22" {...s} stroke={a} />
          <circle cx="46" cy="24" r="4" fill={a} />
        </>
      );
    case 'cable':
      return (
        <>
          <circle cx="60" cy="100" r="40" {...f} opacity="0.4" />
          <path d="M60 4v96" {...s} strokeWidth={3} />
          <rect x="50" y="36" width="20" height="16" rx="3" fill="#fff" {...s} />
          <circle cx="60" cy="10" r="6" fill={INK} />
        </>
      );
    case 'climber':
      return (
        <>
          <path d="M60 4v112" {...s} strokeWidth={3} />
          <rect x="44" y="44" width="32" height="28" rx="6" {...f} stroke={INK} strokeWidth={4} />
          <path d="M44 50l-8-6M76 50l8-6M44 66l-8 6M76 66l8 6" {...s} />
          <path d="M52 56h16" {...s} stroke="#fff" />
        </>
      );
    case 'anchor':
      return (
        <>
          <circle cx="60" cy="20" r="10" {...s} />
          <path d="M60 30v74M40 46h40" {...s} />
          <path d="M26 74c4 18 18 30 34 30s30-12 34-30" {...s} />
          <path d="M20 80l6-8 8 6M100 80l-6-8-8 6" {...s} />
          <circle cx="60" cy="20" r="5" {...f} />
        </>
      );
    case 'earth':
      return (
        <>
          <circle cx="60" cy="60" r="42" fill="#5ac8fa" stroke={INK} strokeWidth="4" />
          <path d="M36 34c10 4 14 14 8 20s2 16 10 14 6 14-2 22M74 26c-4 10 6 14 12 12s10 10 4 18" {...f} stroke={INK} strokeWidth={3} />
          <ellipse cx="60" cy="60" rx="54" ry="14" fill="none" stroke={a} strokeWidth="3" transform="rotate(-20 60 60)" />
        </>
      );
    case 'bioprint':
      return (
        <>
          <path d="M30 14h60v22H30z" fill="#fff" {...s} />
          <path d="M60 36v14" {...s} />
          <path d="M56 50h8l-4 8z" fill={INK} />
          <path d="M28 98c0-20 14-34 32-34s32 14 32 34z" {...f} opacity="0.4" />
          <path d="M60 70c-10-10-24 0-14 12l14 14 14-14c10-12-4-22-14-12z" {...f} stroke={INK} strokeWidth={3} />
        </>
      );
    case 'stem-cell':
      return (
        <>
          <circle cx="60" cy="60" r="40" {...f} opacity="0.3" />
          <circle cx="60" cy="60" r="40" {...s} />
          <circle cx="54" cy="56" r="14" {...f} stroke={INK} strokeWidth={3} />
          <circle cx="82" cy="40" r="5" fill={INK} />
          <circle cx="36" cy="84" r="4" fill={INK} />
          <circle cx="84" cy="80" r="3" fill={INK} />
        </>
      );
    case 'crispr':
      return (
        <>
          <path d="M40 10c0 20 40 30 40 50S40 90 40 110M80 10c0 20-40 30-40 50s40 30 40 50" {...s} />
          {[22, 38, 82, 98].map((y) => (
            <line key={y} x1="46" y1={y} x2="74" y2={y} stroke={INK} strokeWidth="3" />
          ))}
          <path d="M30 60h60" stroke={a} strokeWidth="6" strokeLinecap="round" />
          <path d="M92 50l14 10-14 10" {...s} stroke={a} />
        </>
      );
    case 'heart':
      return (
        <>
          <path d="M60 100L22 62c-14-14-4-40 16-40 10 0 18 6 22 14 4-8 12-14 22-14 20 0 30 26 16 40z" {...f} stroke={INK} strokeWidth={4} />
          <path d="M28 60h18l6-12 10 24 6-12h24" {...s} stroke="#fff" />
        </>
      );
    case 'ballot':
      return (
        <>
          <rect x="20" y="54" width="80" height="54" rx="4" fill="#fff" {...s} />
          <path d="M44 54h32" stroke={INK} strokeWidth="6" />
          <rect x="44" y="12" width="32" height="44" rx="2" {...f} stroke={INK} strokeWidth={3} />
          <path d="M52 32l6 6 10-12" {...s} />
        </>
      );
    case 'assembly':
      return (
        <>
          <path d="M14 96a46 46 0 0192 0" {...s} />
          <path d="M30 96a30 30 0 0160 0" {...s} strokeWidth={3} />
          {[-60, -30, 0, 30, 60].map((r) => (
            <circle key={r} cx="60" cy="56" r="6" fill={a} transform={`rotate(${r} 60 96)`} />
          ))}
          {[-45, -15, 15, 45].map((r) => (
            <circle key={r} cx="60" cy="72" r="5" fill={INK} transform={`rotate(${r} 60 96)`} />
          ))}
        </>
      );
    case 'budget':
      return (
        <>
          <circle cx="60" cy="60" r="40" fill="#fff" {...s} />
          <path d="M60 60V20a40 40 0 0134 60z" {...f} stroke={INK} strokeWidth={3} />
          <path d="M60 60l34 20a40 40 0 01-60 4z" fill={INK} opacity="0.75" />
        </>
      );
    case 'scales':
      return (
        <>
          <path d="M60 16v84M38 104h44M24 34h72" {...s} />
          <path d="M24 34l-12 30h24zM96 34l-12 30h24z" {...s} strokeWidth={3} />
          <path d="M12 64a12 8 0 0024 0zM84 64a12 8 0 0024 0z" {...f} stroke={INK} strokeWidth={3} />
          <circle cx="60" cy="16" r="5" fill={a} />
        </>
      );
    case 'pass':
      return (
        <>
          <rect x="16" y="26" width="88" height="62" rx="8" fill="#fff" {...s} />
          <rect x="16" y="26" width="88" height="16" rx="8" {...f} />
          <circle cx="40" cy="64" r="12" fill={INK} />
          <path d="M62 58h30M62 70h22" {...s} strokeWidth={3} />
        </>
      );
    case 'register':
      return (
        <>
          <path d="M18 24c14-6 28-6 42 4v80c-14-10-28-10-42-4z" fill="#fff" {...s} />
          <path d="M102 24c-14-6-28-6-42 4v80c14-10 28-10 42-4z" {...f} stroke={INK} strokeWidth={4} />
          <path d="M28 46h22M28 58h22M28 70h16" {...s} strokeWidth={2} />
        </>
      );
    case 'key':
      return (
        <>
          <circle cx="38" cy="60" r="20" {...f} stroke={INK} strokeWidth={4} />
          <circle cx="38" cy="60" r="7" fill="#fff" stroke={INK} strokeWidth="3" />
          <path d="M58 60h48M92 60v14M80 60v10" {...s} strokeWidth={6} />
        </>
      );
    case 'trophy':
      return (
        <>
          <path d="M36 16h48v26a24 24 0 01-48 0z" {...f} stroke={INK} strokeWidth={4} />
          <path d="M36 24H20c0 16 8 24 18 24M84 24h16c0 16-8 24-18 24" {...s} strokeWidth={3} />
          <path d="M60 66v20M42 102h36l-4-16H46z" {...s} />
          <path d="M54 30l6-6 6 6-6 6z" fill="#fff" />
        </>
      );
  }
}

export function Artwork({ kind, accent, title, size }: { kind: ArtworkKind; accent: string; title?: string; size?: number }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" width={size} height={size} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} className="artwork">
      {art(kind, accent)}
    </svg>
  );
}
