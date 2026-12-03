import { useEffect, useRef, useState } from 'react';
import type { AnimationScene, Room } from '../../types/museum';
import { Icon } from '../common/Icon';
import './doors.css';

/* =====================================================================
   Salles animees : scenes SVG interactives.
   ===================================================================== */

/* ---------------- Evolution des interfaces ---------------- */
const ERAS = [
  { year: 2006, label: 'Clavier physique', text: 'Douze touches, un écran monochrome et beaucoup de patience pour écrire un message.' },
  { year: 2012, label: 'Écran tactile', text: "Le doigt devient le pointeur. Glisser, pincer, zoomer : des gestes que les enfants apprennent avant de lire." },
  { year: 2022, label: 'Assistant vocal', text: 'On parle aux objets. La voix ouvre le numérique aux personnes qui ne peuvent pas lire un écran.' },
  { year: 2035, label: 'Réalité mixte', text: "Les informations flottent dans l'espace, ancrées aux objets réels. Les mains suffisent." },
  { year: 2046, label: 'Interface ambiante', text: "L'interface se fond dans les murs et le mobilier. Elle apparaît quand on en a besoin, et toujours sur demande." },
];

function InterfacesScene() {
  const [year, setYear] = useState(2006);
  const eraIndex = ERAS.reduce((acc, e, i) => (year >= e.year ? i : acc), 0);
  const era = ERAS[eraIndex];
  return (
    <div className="scene scene--interfaces">
      <svg viewBox="0 0 400 240" className="scene__svg" aria-hidden="true">
        <rect width="400" height="240" fill="#0d1020" />
        <g key={eraIndex} className="scene__device">
          {eraIndex === 0 && (
            <g transform="translate(160 30)">
              <rect width="80" height="180" rx="14" fill="#3a3f55" />
              <rect x="10" y="14" width="60" height="50" fill="#9fb08a" />
              <text x="40" y="44" textAnchor="middle" fontFamily="monospace" fontSize="10" fill="#2a3a20">12:06</text>
              {[...Array(12)].map((_, i) => (
                <rect key={i} x={12 + (i % 3) * 20} y={80 + Math.floor(i / 3) * 22} width="16" height="16" rx="4" fill="#5a607a" />
              ))}
            </g>
          )}
          {eraIndex === 1 && (
            <g transform="translate(150 20)">
              <rect width="100" height="200" rx="16" fill="#14161f" stroke="#7e7a72" strokeWidth="2" />
              <rect x="8" y="20" width="84" height="160" rx="4" fill="#1d2a3d" />
              {[...Array(12)].map((_, i) => (
                <rect key={i} x={16 + (i % 3) * 26} y={30 + Math.floor(i / 3) * 30} width="18" height="18" rx="5" fill={['#5ee7ff', '#d8b46a', '#a77bff', '#6ee7a8'][i % 4]} />
              ))}
              <circle cx="70" cy="140" r="10" fill="rgba(255,255,255,0.3)" className="scene__touch" />
            </g>
          )}
          {eraIndex === 2 && (
            <g transform="translate(200 120)">
              <rect x="-30" y="-40" width="60" height="90" rx="30" fill="#2a2f44" />
              {[30, 50, 70].map((r) => (
                <circle key={r} r={r} fill="none" stroke="#5ee7ff" strokeOpacity={0.6 - r / 150} strokeWidth="2" className="scene__wave" />
              ))}
              <circle r="10" fill="#5ee7ff" />
            </g>
          )}
          {eraIndex === 3 && (
            <g>
              <rect x="40" y="170" width="320" height="10" fill="#3a2f22" />
              <rect x="150" y="120" width="100" height="50" fill="#5a4a3a" />
              <g className="scene__float">
                <rect x="70" y="40" width="110" height="60" rx="8" fill="rgba(94,231,255,0.12)" stroke="#5ee7ff" />
                <rect x="220" y="30" width="110" height="70" rx="8" fill="rgba(167,123,255,0.12)" stroke="#a77bff" />
                <path d="M80 60 h80 M80 75 h60 M230 50 h80 M230 65 h60" stroke="#f3ecdd" strokeOpacity="0.5" />
              </g>
            </g>
          )}
          {eraIndex === 4 && (
            <g>
              <rect width="400" height="240" fill="#152020" />
              <rect x="0" y="180" width="400" height="60" fill="#1d2a28" />
              <rect x="60" y="40" width="280" height="110" rx="6" fill="none" stroke="#6ee7a8" strokeOpacity="0.25" strokeDasharray="6 6" />
              <circle cx="200" cy="95" r="26" fill="none" stroke="#6ee7a8" strokeOpacity="0.7" className="scene__breath" />
              <text x="200" y="100" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="12" fill="#6ee7a8">
                Bonjour
              </text>
            </g>
          )}
        </g>
        <text x="20" y="226" fontFamily="JetBrains Mono, monospace" fontSize="12" fill="#d8b46a">
          {year} / {era.label}
        </text>
      </svg>
      <label className="scene__control">
        <span className="mono">{year}</span>
        <input type="range" min={2006} max={2046} value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Année" />
      </label>
      <p className="scene__caption">{era.text}</p>
    </div>
  );
}

/* ---------------- Foret urbaine 2030 ---------------- */
function UrbanForestScene() {
  const [night, setNight] = useState(false);
  const trees = [
    { x: 40, h: 90, c: '#2f6b47' },
    { x: 90, h: 120, c: '#3d8a5a' },
    { x: 140, h: 100, c: '#2a5e3f' },
    { x: 260, h: 130, c: '#3d8a5a' },
    { x: 310, h: 95, c: '#2f6b47' },
    { x: 360, h: 115, c: '#356f4c' },
  ];
  return (
    <div className="scene scene--forest">
      <svg viewBox="0 0 400 240" className={`scene__svg ${night ? 'is-night' : ''}`} role="img" aria-label={night ? 'Forêt urbaine la nuit' : 'Forêt urbaine en journée'}>
        <defs>
          <linearGradient id="sky-day" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cc4e8" />
            <stop offset="1" stopColor="#d8eef0" />
          </linearGradient>
          <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#060818" />
            <stop offset="1" stopColor="#1d2a3d" />
          </linearGradient>
        </defs>
        <rect width="400" height="240" fill="url(#sky-day)" />
        <rect width="400" height="240" fill="url(#sky-night)" className="scene__night-sky" />
        {night && [...Array(30)].map((_, i) => <circle key={i} cx={(i * 53) % 400} cy={(i * 31) % 110} r="1" fill="#fff" opacity="0.7" />)}
        <g className="scene__buildings" fill={night ? '#151a28' : '#9aa6b5'}>
          <rect x="0" y="80" width="60" height="140" />
          <rect x="180" y="50" width="50" height="170" />
          <rect x="330" y="70" width="70" height="150" />
        </g>
        {night &&
          [...Array(14)].map((_, i) => (
            <rect key={i} x={[8, 22, 36, 190, 205, 340, 356, 372][i % 8]} y={95 + (i % 5) * 22} width="8" height="10" fill="#d8b46a" opacity="0.8" />
          ))}
        <g
          className="scene__celestial"
          role="button"
          tabIndex={0}
          onClick={() => setNight((n) => !n)}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setNight((n) => !n)}
          aria-label={night ? 'Faire lever le soleil' : 'Faire tomber la nuit'}
        >
          {night ? <circle cx="330" cy="40" r="18" fill="#f3ecdd" /> : <circle cx="330" cy="40" r="22" fill="#ffd86b" />}
        </g>
        {trees.map((t, i) => (
          <g key={i} transform={`translate(${t.x} 220)`} className="scene__tree" style={{ animationDelay: `${i * 0.15}s` }}>
            <rect x="-4" y={-t.h * 0.4} width="8" height={t.h * 0.4} fill="#5a3f2a" />
            <circle cy={-t.h * 0.55} r={t.h * 0.3} fill={night ? '#16301f' : t.c} />
            <circle cx={-t.h * 0.15} cy={-t.h * 0.4} r={t.h * 0.2} fill={night ? '#132a1b' : t.c} />
            <circle cx={t.h * 0.15} cy={-t.h * 0.42} r={t.h * 0.2} fill={night ? '#132a1b' : t.c} />
          </g>
        ))}
        {night &&
          [...Array(16)].map((_, i) => (
            <circle key={i} cx={30 + ((i * 47) % 340)} cy={150 + ((i * 13) % 60)} r="2" fill="#e8ff8a" className="scene__firefly" style={{ animationDelay: `${i * 0.3}s` }} />
          ))}
        <rect y="220" width="400" height="20" fill={night ? '#0d1410' : '#4a7a4a'} />
      </svg>
      <div className="scene__readouts">
        <span className="chip">
          Rue minérale : <strong className="mono">{night ? '29' : '41'} °C</strong>
        </span>
        <span className="chip">
          Sous la forêt : <strong className="mono">{night ? '22' : '34'} °C</strong>
        </span>
        <button className="btn btn--ghost btn--sm" onClick={() => setNight((n) => !n)}>
          {night ? 'Faire lever le jour' : 'Faire tomber la nuit'}
        </button>
      </div>
    </div>
  );
}

/* ---------------- Ascenseur spatial ---------------- */
const LAYERS = [
  { km: 0, label: 'Plateforme océanique' },
  { km: 12, label: 'Troposphère' },
  { km: 50, label: 'Stratosphère' },
  { km: 100, label: 'Ligne de Kármán' },
  { km: 400, label: 'Orbite basse' },
  { km: 35786, label: 'Orbite géostationnaire' },
];

function SpaceElevatorScene() {
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setProgress((p) => {
        const next = Math.min(1, p + dt / 14);
        if (next >= 1) setRunning(false);
        return next;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [running]);

  // Echelle logarithmique pour que toutes les couches soient visibles
  const altitude = Math.round(Math.pow(10, progress * Math.log10(35787)) - 1);
  const layer = LAYERS.reduce((acc, l) => (altitude >= l.km ? l : acc), LAYERS[0]);
  const cabinY = 210 - progress * 180;
  const skyDark = Math.min(1, progress * 1.6);

  return (
    <div className="scene scene--elevator">
      <svg viewBox="0 0 400 240" className="scene__svg" aria-hidden="true">
        <rect width="400" height="240" fill="#6aaee0" />
        <rect width="400" height="240" fill="#03040a" opacity={skyDark} />
        {[...Array(40)].map((_, i) => (
          <circle key={i} cx={(i * 71) % 400} cy={(i * 37) % 200} r="1" fill="#fff" opacity={skyDark * 0.9} />
        ))}
        <circle cx="200" cy={520 - progress * 120} r="300" fill="#2a6a9a" opacity={progress} />
        <rect x="198" y="0" width="4" height="230" fill="#d8b46a" opacity="0.8" />
        <rect x="150" y="226" width="100" height="14" fill="#3a3f55" />
        <g transform={`translate(200 ${cabinY})`}>
          <rect x="-16" y="-12" width="32" height="24" rx="5" fill="#f3ecdd" stroke="#5ee7ff" strokeWidth="2" />
          <rect x="-10" y="-6" width="20" height="8" rx="2" fill="#5ee7ff" opacity="0.7" />
        </g>
        <rect x="160" y="8" width="80" height="14" rx="4" fill="#5a607a" opacity={progress > 0.9 ? 1 : 0.3} />
      </svg>
      <div className="scene__readouts">
        <span className="chip">
          Altitude : <strong className="mono">{altitude.toLocaleString('fr-FR')} km</strong>
        </span>
        <span className="chip">{layer.label}</span>
        <button
          className="btn btn--primary btn--sm"
          onClick={() => {
            if (progress >= 1) setProgress(0);
            setRunning((r) => !r);
          }}
        >
          <Icon name={running ? 'pause' : 'play'} size={14} /> {running ? 'Pause' : progress >= 1 ? 'Redescendre et relancer' : "Lancer l'ascension"}
        </button>
      </div>
    </div>
  );
}

export function AnimationRoomView({ room }: { room: Room }) {
  const scene: AnimationScene = room.scene ?? 'interfaces';
  return (
    <article className="animation-room">
      <header className="cartel cartel--inline">
        <span className="cartel__year mono">{room.year}</span>
        <h1 className="cartel__title">{room.title}</h1>
        <p className="cartel__subtitle">{room.subtitle}</p>
        <p className="cartel__summary">{room.summary}</p>
      </header>
      <div className="animation-room__stage panel">
        {scene === 'interfaces' && <InterfacesScene />}
        {scene === 'urban-forest' && <UrbanForestScene />}
        {scene === 'space-elevator' && <SpaceElevatorScene />}
      </div>
      <div className="info-room__sections">
        {room.sections.map((s) => (
          <section key={s.heading} className="info-room__section">
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
