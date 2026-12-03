import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Room } from '../../types/museum';
import { Icon } from '../common/Icon';
import './doors.css';

/* =====================================================================
   Mecaniques Point & Click d'ouverture des portes :
   1. Tableau mural qui pivote pour reveler un interrupteur
   2. Horloge temporelle dont il faut aligner l'aiguille
   3. Statue d'inventeur a activer (3 engrenages)
   4. Badge holographique a scanner (appui long)
   ===================================================================== */

interface PuzzleProps {
  onSolved: () => void;
}

/* ---------------- 1. Tableau pivotant ---------------- */
function PaintingPuzzle({ onSolved }: PuzzleProps) {
  const [flipped, setFlipped] = useState(false);
  const [switched, setSwitched] = useState(false);

  const flip = () => setFlipped(true);
  const pull = () => {
    setSwitched(true);
    window.setTimeout(onSolved, 650);
  };

  return (
    <div className="puzzle puzzle--painting">
      <p className="puzzle__hint">Ce tableau semble légèrement décollé du mur. Cliquez dessus.</p>
      <div className={`painting ${flipped ? 'is-flipped' : ''}`}>
        <button className="painting__front" onClick={flip} disabled={flipped} aria-label="Faire pivoter le tableau">
          <svg viewBox="0 0 200 150" aria-hidden="true">
            <rect width="200" height="150" fill="#1d2a3d" />
            <circle cx="150" cy="40" r="18" fill="#d8b46a" />
            <path d="M0 120 L50 70 L90 105 L130 60 L200 120 V150 H0 Z" fill="#2c3d57" />
            <path d="M0 135 L70 95 L120 125 L200 100 V150 H0 Z" fill="#14202f" />
          </svg>
        </button>
        <div className="painting__back">
          <button
            className={`switch ${switched ? 'is-on' : ''}`}
            onClick={pull}
            disabled={!flipped || switched}
            aria-label="Actionner l'interrupteur caché"
          >
            <span className="switch__lever" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. Horloge temporelle ---------------- */
function ClockPuzzle({ onSolved, room }: PuzzleProps & { room: Room }) {
  // La cible depend de l'annee de la salle : un chiffre entre 1 et 12.
  const digits = room.year.replace(/\D/g, '');
  const target = ((Number(digits.slice(-2)) || 7) % 12) + 1;
  const targetAngle = (target % 12) * 30;
  const [angle, setAngle] = useState(180);
  const [solved, setSolved] = useState(false);
  const faceRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const diff = Math.abs(((angle - targetAngle + 540) % 360) - 180);

  useEffect(() => {
    if (!solved && diff < 8) {
      setSolved(true);
      window.setTimeout(onSolved, 700);
    }
  }, [diff, solved, onSolved]);

  const angleFromPointer = (e: ReactPointerEvent) => {
    const rect = faceRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const a = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
    setAngle((a + 360) % 360);
  };

  const rotate = (delta: number) => setAngle((a) => (a + delta + 360) % 360);

  return (
    <div className="puzzle puzzle--clock">
      <p className="puzzle__hint">
        Alignez l'aiguille dorée sur le repère lumineux (glissez l'aiguille ou utilisez les flèches).
      </p>
      <svg
        ref={faceRef}
        viewBox="0 0 200 200"
        className={`clock-face ${solved ? 'is-solved' : ''}`}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          angleFromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && angleFromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        tabIndex={0}
        role="slider"
        aria-label="Aiguille de l'horloge temporelle"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={Math.round(angle)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') rotate(6);
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') rotate(-6);
        }}
      >
        <circle cx="100" cy="100" r="92" fill="#121624" stroke="#d8b46a" strokeWidth="4" />
        {[...Array(12)].map((_, i) => (
          <text
            key={i}
            x={100 + Math.sin((i + 1) * (Math.PI / 6)) * 72}
            y={104 - Math.cos((i + 1) * (Math.PI / 6)) * 72}
            textAnchor="middle"
            fontFamily="Cormorant Garamond, serif"
            fontSize="16"
            fill={i + 1 === target ? '#5ee7ff' : '#b9b2a3'}
          >
            {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i]}
          </text>
        ))}
        <circle
          cx={100 + Math.sin((targetAngle * Math.PI) / 180) * 88}
          cy={100 - Math.cos((targetAngle * Math.PI) / 180) * 88}
          r="6"
          fill="#5ee7ff"
          className="clock-face__target"
        />
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="30"
          stroke="#d8b46a"
          strokeWidth="5"
          strokeLinecap="round"
          transform={`rotate(${angle} 100 100)`}
        />
        <circle cx="100" cy="100" r="7" fill="#d8b46a" />
      </svg>
      <div className="puzzle__row">
        <button className="btn btn--ghost btn--icon" onClick={() => rotate(-6)} aria-label="Tourner à gauche">
          <Icon name="arrow-left" />
        </button>
        <span className="mono puzzle__readout">{solved ? 'ALIGNÉ' : `${Math.round(diff)} deg`}</span>
        <button className="btn btn--ghost btn--icon" onClick={() => rotate(6)} aria-label="Tourner à droite">
          <Icon name="arrow-right" />
        </button>
      </div>
    </div>
  );
}

/* ---------------- 3. Statue d'inventeur ---------------- */
function StatuePuzzle({ onSolved }: PuzzleProps) {
  const [gears, setGears] = useState([false, false, false]);
  const all = gears.every(Boolean);

  useEffect(() => {
    if (all) {
      const id = window.setTimeout(onSolved, 800);
      return () => clearTimeout(id);
    }
  }, [all, onSolved]);

  return (
    <div className="puzzle puzzle--statue">
      <p className="puzzle__hint">La statue de l'inventeur est figée. Remettez ses trois engrenages en marche.</p>
      <svg viewBox="0 0 200 220" className={`statue ${all ? 'is-awake' : ''}`} aria-hidden="true">
        <circle cx="100" cy="48" r="26" fill="#8c8576" />
        <circle cx="90" cy="46" r="4" className="statue__eye" />
        <circle cx="110" cy="46" r="4" className="statue__eye" />
        <path d="M60 150 q0 -70 40 -74 q40 4 40 74 Z" fill="#8c8576" />
        <path d="M60 110 l-24 22 M140 110 l26 -30" stroke="#8c8576" strokeWidth="12" strokeLinecap="round" />
        <circle cx="168" cy="76" r="9" fill="#d8b46a" className="statue__bulb" />
        <rect x="40" y="150" width="120" height="58" rx="4" fill="#5c5649" />
      </svg>
      <div className="puzzle__row">
        {gears.map((on, i) => (
          <button
            key={i}
            className={`gear ${on ? 'is-on' : ''}`}
            onClick={() => setGears((g) => g.map((v, k) => (k === i ? true : v)))}
            aria-pressed={on}
            aria-label={`Engrenage ${i + 1}`}
          >
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path
                d="M20 4l3 5 6-1 1 6 5 3-3 5 3 5-5 3-1 6-6-1-3 5-3-5-6 1-1-6-5-3 3-5-3-5 5-3 1-6 6 1Z"
                fill="currentColor"
              />
              <circle cx="20" cy="20" r="6" fill="#121624" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- 4. Badge holographique ---------------- */
function BadgePuzzle({ onSolved }: PuzzleProps) {
  const [progress, setProgress] = useState(0);
  const holding = useRef(false);
  const solved = progress >= 100;

  useEffect(() => {
    const id = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 100) return p;
        return holding.current ? Math.min(100, p + 6) : Math.max(0, p - 4);
      });
    }, 50);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (solved) {
      const id = window.setTimeout(onSolved, 500);
      return () => clearTimeout(id);
    }
  }, [solved, onSolved]);

  const start = () => (holding.current = true);
  const stop = () => (holding.current = false);

  return (
    <div className="puzzle puzzle--badge">
      <p className="puzzle__hint">Maintenez votre badge contre le scanner jusqu'à la validation (clic maintenu ou touche Espace).</p>
      <button
        className={`scanner ${solved ? 'is-solved' : ''}`}
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={stop}
        aria-label="Scanner le badge holographique"
      >
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(94,231,255,0.2)" strokeWidth="6" />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="#5ee7ff"
            strokeWidth="6"
            strokeDasharray={`${(progress / 100) * 326.7} 326.7`}
            transform="rotate(-90 60 60)"
            strokeLinecap="round"
          />
          <rect x="40" y="30" width="40" height="58" rx="6" fill="rgba(94,231,255,0.15)" stroke="#5ee7ff" strokeWidth="2" />
          <circle cx="60" cy="50" r="8" fill="none" stroke="#5ee7ff" strokeWidth="2" />
          <path d="M48 70h24M50 77h20" stroke="#5ee7ff" strokeWidth="2" />
        </svg>
        <span className="mono">{solved ? 'ACCÈS AUTORISÉ' : `${Math.round(progress)}%`}</span>
      </button>
    </div>
  );
}

/* ---------------- Conteneur ---------------- */
interface DoorLockPuzzleProps {
  room: Room;
  onSolved: () => void;
  onCancel: () => void;
}

const TITLES = {
  painting: 'Le tableau mural',
  clock: "L'horloge temporelle",
  statue: "La statue de l'inventeur",
  badge: 'Le scanner holographique',
} as const;

export function DoorLockPuzzle({ room, onSolved, onCancel }: DoorLockPuzzleProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="puzzle-title">
      <div className="modal panel lock-puzzle">
        <header className="modal__header">
          <div>
            <span className="eyebrow">
              Porte {room.position} verrouillée / {room.year}
            </span>
            <h2 id="puzzle-title">{TITLES[room.lockPuzzle]}</h2>
            <p className="lock-puzzle__room">{room.title}</p>
          </div>
          <button className="btn btn--icon btn--ghost" onClick={onCancel} aria-label="Fermer">
            <Icon name="close" />
          </button>
        </header>
        {room.lockPuzzle === 'painting' && <PaintingPuzzle onSolved={onSolved} />}
        {room.lockPuzzle === 'clock' && <ClockPuzzle onSolved={onSolved} room={room} />}
        {room.lockPuzzle === 'statue' && <StatuePuzzle onSolved={onSolved} />}
        {room.lockPuzzle === 'badge' && <BadgePuzzle onSolved={onSolved} />}
      </div>
    </div>
  );
}
