import { useMemo, useState } from 'react';
import type { ArtifactKind } from '../../types/museum';
import { useMuseum } from '../../state/MuseumContext';
import './doors.css';

/* =====================================================================
   Artefacts SVG interactifs des salles informatives.
   ===================================================================== */

/* ---------------- Mur de commits (open source) ---------------- */
function OpenSourceArtifact() {
  const cells = useMemo(() => [...Array(7 * 26)].map((_, i) => ((i * 7919) % 13) / 13), []);
  const [lit, setLit] = useState<Set<number>>(new Set());
  const toggle = (i: number) =>
    setLit((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  return (
    <figure className="artifact">
      <svg viewBox="0 0 280 90" className="artifact__svg" role="group" aria-label="Mur de contributions open-source interactif">
        {cells.map((v, i) => {
          const x = Math.floor(i / 7) * 10.5 + 4;
          const y = (i % 7) * 10.5 + 8;
          const on = lit.has(i);
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="8.5"
              height="8.5"
              rx="2"
              className="artifact__commit"
              fill={on ? '#5ee7ff' : `rgba(216,180,106,${0.12 + v * 0.75})`}
              onClick={() => toggle(i)}
            />
          );
        })}
      </svg>
      <figcaption>
        <span>
          Mur des contributions, 2006 - 2015. Cliquez pour ajouter votre propre contribution :{' '}
          <strong className="mono">{lit.size}</strong> ajoutée(s).
        </span>
      </figcaption>
    </figure>
  );
}

/* ---------------- Illustration 2007 (anomalie 2) ---------------- */
function PocketWorldArtifact() {
  const { reportAnomaly } = useMuseum();
  const people = [
    { x: 40, hair: '#3a2a1f', coat: '#4a5a7a', item: 'flip' },
    { x: 85, hair: '#1a1a1a', coat: '#7a4a4a', item: 'cap' },
    { x: 130, hair: '#6b4a2f', coat: '#4a6a5a', item: 'mp3' },
    { x: 175, hair: '#2a1f1a', coat: '#5a4a7a', item: 'headset' },
    { x: 220, hair: '#8a6a3f', coat: '#6a6a6a', item: 'flip' },
    { x: 265, hair: '#1f1f2a', coat: '#7a6a4a', item: 'scarf' },
  ];
  return (
    <figure className="artifact">
      <svg viewBox="0 0 320 190" className="artifact__svg artifact__svg--sepia" role="img" aria-label="Illustration de 2007 : file d'attente devant une boutique de téléphones">
        <rect width="320" height="190" fill="#e9dcc0" />
        <rect x="0" y="20" width="320" height="110" fill="#d8c7a3" />
        <rect x="20" y="34" width="120" height="70" fill="#c9b48a" stroke="#8a7550" />
        <text x="80" y="76" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" fill="#5a4a30">
          NOUVEAU
        </text>
        <rect x="190" y="30" width="110" height="100" fill="#bfa77a" stroke="#8a7550" />
        <rect x="230" y="70" width="30" height="60" fill="#8a7550" />
        <rect x="0" y="130" width="320" height="60" fill="#cbb995" />
        {people.map((p, i) => (
          <g key={i} transform={`translate(${p.x} 0)`}>
            <rect x="-12" y="106" width="24" height="44" rx="8" fill={p.coat} />
            <rect x="-9" y="148" width="7" height="22" fill="#3a3a3a" />
            <rect x="2" y="148" width="7" height="22" fill="#3a3a3a" />
            <circle cx="0" cy="94" r="11" fill="#e4c4a0" />
            <path d="M-11 92 q11 -16 22 0 q-4 -6 -11 -6 q-7 0 -11 6Z" fill={p.hair} />
            {p.item === 'flip' && <rect x="10" y="112" width="6" height="11" rx="1" fill="#444" />}
            {p.item === 'cap' && <path d="M-12 88 q12 -14 24 0 h6 v3 h-30Z" fill="#a33" />}
            {p.item === 'mp3' && <path d="M-6 98 q-4 14 -2 20 M6 98 q4 14 2 20" stroke="#fff" strokeWidth="1.2" fill="none" />}
            {p.item === 'scarf' && <rect x="-11" y="104" width="22" height="6" fill="#8a3" />}
            {p.item === 'headset' && (
              // Anomalie 2 : casque de realite mixte de 2042 sur une illustration de 2007
              <g
                className="artifact__anomaly"
                onClick={() => reportAnomaly(2)}
                role="button"
                tabIndex={0}
                aria-label="Détail de l'illustration : visiteur au visage masqué"
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && reportAnomaly(2)}
              >
                <rect x="-11" y="88" width="22" height="8" rx="4" fill="#2a3a4a" />
                <rect x="-9" y="89.5" width="18" height="5" rx="2.5" fill="#7fb8c8" opacity="0.85" />
                <path d="M-11 92 q-3 -10 11 -14 q14 4 11 14" fill="none" stroke="#2a3a4a" strokeWidth="1.6" />
                <circle cx="12" cy="92" r="1.2" fill="#9fe" />
                <rect x="-13" y="76" width="26" height="24" fill="transparent" />
              </g>
            )}
          </g>
        ))}
        <text x="310" y="184" textAnchor="end" fontFamily="Georgia, serif" fontStyle="italic" fontSize="9" fill="#6a5a40">
          Illustration d'exposition, 2007
        </text>
      </svg>
      <figcaption>Le jour du lancement, une file d'attente s'étire devant la boutique. Illustration d'époque restaurée.</figcaption>
    </figure>
  );
}

/* ---------------- Concours Lepine ---------------- */
function LepineArtifact() {
  const [blueprint, setBlueprint] = useState(false);
  return (
    <figure className="artifact">
      <button className="artifact__toggle" onClick={() => setBlueprint((b) => !b)} aria-pressed={blueprint}>
        <svg viewBox="0 0 280 170" className={`artifact__svg ${blueprint ? 'is-blueprint' : ''}`} aria-hidden="true">
          <rect width="280" height="170" rx="8" fill={blueprint ? '#123a6a' : '#1a1f33'} />
          {blueprint &&
            [...Array(14)].map((_, i) => <path key={i} d={`M${i * 20} 0 V170 M0 ${i * 13} H280`} stroke="#ffffff" strokeOpacity="0.08" />)}
          <g stroke={blueprint ? '#cfe8ff' : '#d8b46a'} strokeWidth="2.5" fill="none">
            <path d="M90 50 h100 v80 h-100 Z" />
            <path d="M100 60 h80 v40 h-80 Z" strokeDasharray={blueprint ? '5 4' : undefined} />
            <path d="M110 130 v18 M170 130 v18 M100 148 h80" />
            <circle cx="140" cy="115" r="8" />
            <path d="M190 70 q30 0 30 30 q0 30 -30 30" />
          </g>
          {blueprint ? (
            <g fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#cfe8ff">
              <text x="196" y="66">échangeur</text>
              <text x="40" y="82">filtre céram.</text>
              <text x="108" y="160">pieds imprimés 3D</text>
            </g>
          ) : (
            <g transform="translate(40 30)">
              <circle r="22" fill="#d8b46a" />
              <circle r="16" fill="none" stroke="#9c7a3f" strokeWidth="2" />
              <text y="5" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontWeight="700" fontSize="14" fill="#1a1408">
                2025
              </text>
            </g>
          )}
        </svg>
      </button>
      <figcaption>Cuisinière collective à récupération de chaleur. Cliquez pour afficher le plan publié sous licence libre.</figcaption>
    </figure>
  );
}

/* ---------------- Turbine hydraulique (salle de l'anomalie 4) ---------------- */
function HydroTurbineArtifact() {
  const [current, setCurrent] = useState(1.2);
  const rpm = Math.round(current * 14);
  const kw = Math.round(current * current * 9.5);
  return (
    <figure className="artifact">
      <svg viewBox="0 0 300 170" className="artifact__svg" aria-hidden="true">
        <defs>
          <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f6f8a" />
            <stop offset="1" stopColor="#0a2a3a" />
          </linearGradient>
        </defs>
        <rect width="300" height="170" fill="url(#water)" />
        <path d="M0 20 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#9fe" strokeOpacity="0.4" fill="none" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M${-40 + i * 10} ${50 + i * 22} h60`}
            stroke="#bff"
            strokeOpacity="0.35"
            strokeWidth="2"
            className="artifact__flow"
            style={{ animationDuration: `${3 / current}s`, animationDelay: `${i * 0.3}s` }}
          />
        ))}
        <rect x="0" y="150" width="300" height="20" fill="#3a2f22" />
        <rect x="146" y="120" width="8" height="32" fill="#7e7a72" />
        <g transform="translate(150 95)">
          <g className="artifact__rotor" style={{ animationDuration: `${6 / current}s` }}>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <path key={a} d="M0 0 L8 -34 Q0 -40 -8 -34 Z" fill="#d8b46a" transform={`rotate(${a})`} />
            ))}
          </g>
          <circle r="8" fill="#b8975a" />
        </g>
      </svg>
      <figcaption>
        <label className="artifact__slider">
          Vitesse du courant : <strong className="mono">{current.toFixed(1)} m/s</strong>
          <input type="range" min="0.4" max="3" step="0.1" value={current} onChange={(e) => setCurrent(Number(e.target.value))} />
        </label>
        <span className="mono">
          {rpm} tr/min / {kw} kW
        </span>
      </figcaption>
    </figure>
  );
}

/* ---------------- Fusion ---------------- */
function FusionArtifact() {
  const [heat, setHeat] = useState(0.3);
  return (
    <figure className="artifact">
      <svg
        viewBox="0 0 300 170"
        className="artifact__svg"
        onPointerMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const dx = (e.clientX - r.left) / r.width - 0.5;
          const dy = (e.clientY - r.top) / r.height - 0.5;
          setHeat(Math.max(0.15, 1 - Math.hypot(dx, dy) * 2));
        }}
        onPointerLeave={() => setHeat(0.3)}
        role="img"
        aria-label="Plasma de fusion dans un tokamak"
      >
        <rect width="300" height="170" fill="#07080d" />
        <ellipse cx="150" cy="85" rx="120" ry="55" fill="none" stroke="#3a3f55" strokeWidth="18" />
        <ellipse cx="150" cy="85" rx="120" ry="55" fill="none" stroke="#a77bff" strokeWidth={6 + heat * 10} opacity={0.4 + heat * 0.6} className="artifact__plasma" style={{ filter: `blur(${2 + heat * 4}px)` }} />
        <ellipse cx="150" cy="85" rx="120" ry="55" fill="none" stroke="#fff" strokeWidth="2" opacity={heat} />
        {[...Array(10)].map((_, i) => (
          <rect key={i} x={28 + i * 25} y="20" width="10" height="130" rx="3" fill="#2a2f44" opacity="0.6" />
        ))}
      </svg>
      <figcaption>
        <span>
          Température du plasma : <strong className="mono">{Math.round(50 + heat * 100)} millions de degrés</strong>. Approchez le curseur du
          centre.
        </span>
      </figcaption>
    </figure>
  );
}

/* ---------------- Medecine regenerative ---------------- */
function RegenerativeArtifact() {
  const [layers, setLayers] = useState(1);
  return (
    <figure className="artifact">
      <svg viewBox="0 0 300 170" className="artifact__svg" aria-hidden="true">
        <rect width="300" height="170" fill="#120d16" />
        <g transform="translate(150 88)" className="artifact__heart">
          <path
            d="M0 40 C-60 0 -50 -50 -10 -40 C0 -38 0 -30 0 -26 C0 -30 0 -38 10 -40 C50 -50 60 0 0 40Z"
            fill="#ff5a7a"
            opacity={0.25 + layers * 0.15}
          />
          {[...Array(layers)].map((_, i) => (
            <path
              key={i}
              d={`M${-40 + i * 4} ${-20 + i * 10} q40 ${-10 + i * 3} 80 0`}
              stroke="#ffd0da"
              strokeWidth="1.5"
              fill="none"
              opacity="0.8"
            />
          ))}
        </g>
        <path d="M20 150 h60 l10 -20 l10 30 l10 -40 l10 30 h160" stroke="#6ee7a8" strokeWidth="2" fill="none" className="artifact__ecg" />
      </svg>
      <figcaption>
        <button className="btn btn--ghost btn--sm" onClick={() => setLayers((l) => (l >= 5 ? 1 : l + 1))}>
          Imprimer une couche de tissu
        </button>
        <span className="mono">{layers}/5 couches</span>
      </figcaption>
    </figure>
  );
}

/* ---------------- Assemblee citoyenne ---------------- */
function CitizenAssemblyArtifact() {
  const seats = useMemo(() => {
    const list: { x: number; y: number }[] = [];
    [60, 85, 110].forEach((r, row) => {
      const n = 9 + row * 4;
      for (let i = 0; i < n; i++) {
        const a = Math.PI + (Math.PI * i) / (n - 1);
        list.push({ x: 150 + Math.cos(a) * r, y: 150 + Math.sin(a) * r });
      }
    });
    return list;
  }, []);
  const [filled, setFilled] = useState<Set<number>>(new Set());
  const pct = Math.round((filled.size / seats.length) * 100);
  return (
    <figure className="artifact">
      <svg viewBox="0 0 300 170" className="artifact__svg" role="group" aria-label="Hémicycle de l'assemblée citoyenne">
        <rect width="300" height="170" fill="#0d1a18" />
        {seats.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r="6"
            className="artifact__seat"
            fill={filled.has(i) ? '#6ee7a8' : '#2a3a36'}
            onClick={() =>
              setFilled((f) => {
                const next = new Set(f);
                if (next.has(i)) next.delete(i);
                else next.add(i);
                return next;
              })
            }
          />
        ))}
        <rect x="130" y="140" width="40" height="14" rx="3" fill="#d8b46a" />
      </svg>
      <figcaption>
        <span>
          Sièges tirés au sort : <strong className="mono">{filled.size}</strong> ({pct}%).{' '}
          {pct > 50 ? 'Quorum atteint : la proposition peut être débattue.' : 'Cliquez sur les sièges pour réunir le quorum.'}
        </span>
      </figcaption>
    </figure>
  );
}

export function RoomArtifact({ kind }: { kind: ArtifactKind }) {
  switch (kind) {
    case 'open-source':
      return <OpenSourceArtifact />;
    case 'pocket-world':
      return <PocketWorldArtifact />;
    case 'lepine':
      return <LepineArtifact />;
    case 'hydro-turbine':
      return <HydroTurbineArtifact />;
    case 'fusion':
      return <FusionArtifact />;
    case 'regenerative':
      return <RegenerativeArtifact />;
    case 'citizen-assembly':
      return <CitizenAssemblyArtifact />;
    default:
      return null;
  }
}
