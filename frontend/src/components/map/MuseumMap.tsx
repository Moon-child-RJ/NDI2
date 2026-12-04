import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { FLOORS, ROOMS, getFloor, roomsOfFloor } from '../../data/roomsData';
import { CORRIDOR_HINT, HALL_LINES } from '../../data/dialoguesData';
import { PenguinGuide } from '../visual-novel/PenguinGuide';
import { DoorLockPuzzle } from '../doors/DoorLockPuzzle';
import { PopoProfileCard } from '../brandak/PopoProfileCard';
import { Icon } from '../common/Icon';
import { audioEngine } from '../../services/audioEngine';
import {
  cameraX,
  depthScale,
  directionTo,
  nearestHotspot,
  step,
  type Box,
  type Hotspot,
  type Vec,
} from '../../engine/mapMovement';
import type { DoorStatus, FloorId, Room } from '../../types/museum';
import './map.css';

/* =====================================================================
   Map jouable du musee (defi ESIEA) : Popo se deplace dans le hall et
   dans les galeries des trois etages. Toute la navigation passe par
   cette map : portes des salles, ascenseur dore et horloge du hall.
   Le decor est construit en HTML/CSS, la scene fait 720 unites de haut
   et s'adapte a la hauteur de l'ecran.
   ===================================================================== */

const STAGE_H = 720;
const WALL_BASE = 430;
const BOUNDS_Y = { y1: 458, y2: 700 };
const DOOR_Y = 470;

type Level = 0 | FloorId;

interface Pedestal {
  x: number;
  y: number;
  kind: 'bust' | 'figure' | 'vase' | 'sphere';
}
interface Painting {
  x: number;
  w: number;
  h: number;
  top: number;
  art: 1 | 2 | 3 | 4 | 5;
}
interface Layout {
  width: number;
  elevatorX: number;
  doors: number[];
  pedestals: Pedestal[];
  paintings: Painting[];
  clockX?: number;
  cardX?: number;
}

const PEDESTAL_HALF = { hx: 46, hy: 20 };

const HALL_LAYOUT: Layout = {
  width: 2000,
  elevatorX: 1000,
  doors: [],
  clockX: 540,
  cardX: 1440,
  pedestals: [
    { x: 250, y: 650, kind: 'figure' },
    { x: 700, y: 590, kind: 'bust' },
    { x: 1300, y: 590, kind: 'sphere' },
    { x: 1750, y: 650, kind: 'vase' },
  ],
  paintings: [
    { x: 220, w: 210, h: 150, top: 170, art: 1 },
    { x: 1760, w: 220, h: 150, top: 170, art: 5 },
  ],
};

const FLOOR_LAYOUT: Layout = {
  width: 2700,
  elevatorX: 300,
  doors: [720, 1140, 1560, 1980, 2400],
  pedestals: [
    { x: 930, y: 640, kind: 'bust' },
    { x: 1770, y: 640, kind: 'figure' },
    { x: 2580, y: 620, kind: 'vase' },
  ],
  paintings: [
    { x: 510, w: 110, h: 150, top: 190, art: 2 },
    { x: 930, w: 150, h: 110, top: 210, art: 4 },
    { x: 1350, w: 120, h: 160, top: 185, art: 1 },
    { x: 1770, w: 150, h: 110, top: 210, art: 5 },
    { x: 2190, w: 110, h: 150, top: 190, art: 3 },
  ],
};

const STATUS_LABEL: Record<DoorStatus, string> = {
  locked: 'Verrouillée',
  unlocked: 'Ouverte',
  visited: 'Visitée',
  anomaly: 'Anomalie',
};

const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

const KEY_DIRS: Record<string, Vec> = {
  arrowleft: { x: -1, y: 0 },
  q: { x: -1, y: 0 },
  a: { x: -1, y: 0 },
  arrowright: { x: 1, y: 0 },
  d: { x: 1, y: 0 },
  arrowup: { x: 0, y: -1 },
  z: { x: 0, y: -1 },
  w: { x: 0, y: -1 },
  arrowdown: { x: 0, y: 1 },
  s: { x: 0, y: 1 },
};

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
const inDialogue = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest('.modal-backdrop, .dialogue__choices, .dialogue__choice');

function Statue({ kind }: { kind: Pedestal['kind'] }) {
  switch (kind) {
    case 'bust':
      return (
        <svg viewBox="0 0 80 90" aria-hidden="true">
          <path d="M14 88c0-20 10-30 26-30s26 10 26 30z" fill="url(#marble)" />
          <ellipse cx="40" cy="34" rx="17" ry="21" fill="url(#marble)" />
          <path d="M24 26c4-14 28-14 32 0-6-5-26-5-32 0z" fill="#c8d6d4" />
        </svg>
      );
    case 'figure':
      return (
        <svg viewBox="0 0 80 150" aria-hidden="true">
          <circle cx="40" cy="20" r="12" fill="url(#marble)" />
          <path d="M26 40h28l6 50-8 2-4 56H32l-4-56-8-2z" fill="url(#marble)" />
          <path d="M54 44l14 26-6 4-12-20z" fill="url(#marble)" />
        </svg>
      );
    case 'vase':
      return (
        <svg viewBox="0 0 80 100" aria-hidden="true">
          <path d="M26 4h28v8c0 6-8 8-8 16 0 10 22 16 22 40 0 18-14 30-28 30S12 86 12 68c0-24 22-30 22-40 0-8-8-10-8-16z" fill="url(#marble)" />
          <path d="M18 62h44" stroke="#d7b46a" strokeWidth="3" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 90" aria-hidden="true">
          <circle cx="40" cy="44" r="34" fill="none" stroke="#d7b46a" strokeWidth="4" />
          <ellipse cx="40" cy="44" rx="34" ry="12" fill="none" stroke="#d7b46a" strokeWidth="3" />
          <circle cx="40" cy="44" r="12" fill="url(#marble)" />
          <path d="M30 86h20l-4-8h-12z" fill="#d7b46a" />
        </svg>
      );
  }
}

function HallClock({ now, impossible, dateLabel }: { now: Date; impossible: boolean; dateLabel: string }) {
  return (
    <span className={`map-clock ${impossible ? 'is-impossible' : ''}`}>
      <svg viewBox="0 0 100 100" className="map-clock__face" aria-hidden="true">
        <circle cx="50" cy="50" r="47" fill="#f8f3e6" stroke="#d7b46a" strokeWidth="5" />
        {[...Array(12)].map((_, i) => (
          <line key={i} x1="50" y1="9" x2="50" y2={i % 3 === 0 ? 18 : 14} stroke="#2b2a26" strokeWidth={i % 3 === 0 ? 3 : 1.5} transform={`rotate(${i * 30} 50 50)`} />
        ))}
        <line x1="50" y1="50" x2="50" y2="28" stroke="#2b2a26" strokeWidth="4" strokeLinecap="round" transform={`rotate(${(now.getHours() % 12) * 30 + now.getMinutes() / 2} 50 50)`} />
        <line x1="50" y1="50" x2="50" y2="18" stroke="#2b2a26" strokeWidth="3" strokeLinecap="round" transform={`rotate(${now.getMinutes() * 6} 50 50)`} />
        <line x1="50" y1="56" x2="50" y2="15" stroke="#ff375f" strokeWidth="1.4" transform={`rotate(${now.getSeconds() * 6} 50 50)`} />
        <circle cx="50" cy="50" r="3.5" fill="#2b2a26" />
      </svg>
      <span className="map-clock__date">{dateLabel}</span>
    </span>
  );
}

export function MuseumMap({ level, spawn }: { level: Level; spawn?: string }) {
  const { visitor, ui, go, say, doorStatus, unlockDoor, reportAnomaly } = useMuseum();
  const layout = level === 0 ? HALL_LAYOUT : FLOOR_LAYOUT;
  const rooms = useMemo(() => (level === 0 ? [] : roomsOfFloor(level)), [level]);

  /* ---------- Geometrie : limites, obstacles, points d'interet ---------- */
  const bounds: Box = useMemo(() => ({ x1: 40, x2: layout.width - 40, ...BOUNDS_Y }), [layout.width]);
  const obstacles: Box[] = useMemo(
    () =>
      layout.pedestals.map((p) => ({
        x1: p.x - PEDESTAL_HALF.hx,
        x2: p.x + PEDESTAL_HALF.hx,
        y1: p.y - PEDESTAL_HALF.hy,
        y2: p.y + PEDESTAL_HALF.hy,
      })),
    [layout],
  );
  const hotspots: Hotspot[] = useMemo(() => {
    const list: Hotspot[] = [{ id: 'elevator', x: layout.elevatorX, y: DOOR_Y, rangeX: 95, rangeY: 46 }];
    rooms.forEach((r, i) => list.push({ id: `door-${r.id}`, x: layout.doors[i], y: DOOR_Y, rangeX: 80, rangeY: 46 }));
    if (layout.cardX) list.push({ id: 'card', x: layout.cardX, y: DOOR_Y, rangeX: 90, rangeY: 50 });
    if (layout.clockX) list.push({ id: 'clock', x: layout.clockX, y: DOOR_Y, rangeX: 90, rangeY: 50 });
    return list;
  }, [layout, rooms]);

  const spawnPos = useMemo<Vec>(() => {
    const h = hotspots.find((s) => s.id === spawn);
    if (h) return { x: h.x, y: DOOR_Y + 26 };
    if (level === 0) return { x: layout.elevatorX, y: BOUNDS_Y.y2 - 8 };
    return { x: layout.elevatorX, y: DOOR_Y + 26 };
  }, [hotspots, spawn, level, layout.elevatorX]);

  /* ---------- Etat de la scene ---------- */
  const [pos, setPos] = useState<Vec>(spawnPos);
  const [moving, setMoving] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [viewport, setViewport] = useState({ w: 1280, h: 660 });
  const [puzzleRoom, setPuzzleRoom] = useState<Room | null>(null);
  const [elevatorOpen, setElevatorOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [impossible, setImpossible] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<Vec>(spawnPos);
  const keys = useRef(new Set<string>());
  const padDir = useRef<Vec>({ x: 0, y: 0 });
  const target = useRef<{ point: Vec; interact?: string } | null>(null);
  const stuckFrames = useRef(0);

  const paused = !!puzzleRoom || elevatorOpen || cardOpen || ui.mapOpen || ui.notebookOpen || ui.customizerOpen;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  /* ---------- Taille de l'ecran et echelle ---------- */
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setViewport({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = viewport.h / STAGE_H;
  const viewWorldW = viewport.w / scale;
  const camX = cameraX(pos.x, layout.width, viewWorldW);

  /* ---------- Horloge du hall (anomalie 3) ---------- */
  useEffect(() => {
    if (level !== 0) return;
    const id = window.setInterval(() => {
      const d = new Date();
      setNow(d);
      if (d.getSeconds() % 15 === 0) {
        setImpossible(true);
        window.setTimeout(() => setImpossible(false), 1400);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [level]);
  const dateLabel = impossible ? '32 Décembre 2046' : `${now.getDate()} ${MONTHS[now.getMonth()]} 2046`;
  const impossibleRef = useRef(impossible);
  impossibleRef.current = impossible;

  /* ---------- Accueil ---------- */
  useEffect(() => {
    if (level === 0 && spawn !== 'elevator') {
      const line = visitor.visitedDoors.length === 0 ? HALL_LINES[0] : HALL_LINES[1];
      say(line.text, line.expression);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Interactions ---------- */
  const interact = useCallback(
    (id: string) => {
      if (id === 'elevator') {
        setElevatorOpen(true);
        return;
      }
      if (id === 'card') {
        setCardOpen(true);
        return;
      }
      if (id === 'clock') {
        if (impossibleRef.current) reportAnomaly(3);
        else say("L'horloge du hall égrène les secondes. Elle a parfois des absences... Gardez un oeil dessus.", 'neutral');
        return;
      }
      const roomId = Number(id.replace('door-', ''));
      const room = rooms.find((r) => r.id === roomId);
      if (!room) return;
      if (doorStatus(room.id) === 'locked') {
        setPuzzleRoom(room);
        say(CORRIDOR_HINT, 'neutral');
      } else {
        go({ name: 'room', roomId: room.id });
      }
    },
    [rooms, doorStatus, go, say, reportAnomaly],
  );
  const interactRef = useRef(interact);
  interactRef.current = interact;

  const near = nearestHotspot(pos, hotspots);
  const nearRef = useRef(near);
  nearRef.current = near;

  /* ---------- Clavier ---------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      audioEngine.autoStartAmbient();
      if (pausedRef.current || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (KEY_DIRS[k]) {
        e.preventDefault();
        keys.current.add(k);
        target.current = null;
        return;
      }
      // Entree : interagir avec le point d'interet le plus proche (porte, ascenseur, horloge, carte)
      if (k === 'enter' && !inDialogue(e.target)) {
        if (nearRef.current) {
          e.preventDefault();
          interactRef.current(nearRef.current.id);
        }
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const clear = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, []);

  useEffect(() => {
    if (paused) keys.current.clear();
  }, [paused]);

  /* ---------- Boucle de deplacement ---------- */
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!pausedRef.current) {
        let dir: Vec = { x: 0, y: 0 };
        keys.current.forEach((k) => {
          dir = { x: dir.x + KEY_DIRS[k].x, y: dir.y + KEY_DIRS[k].y };
        });
        dir = { x: dir.x + padDir.current.x, y: dir.y + padDir.current.y };

        const goal = target.current;
        if (dir.x === 0 && dir.y === 0 && goal) {
          const toGoal = directionTo(posRef.current, goal.point);
          if (!toGoal) {
            target.current = null;
            if (goal.interact) interactRef.current(goal.interact);
          } else dir = toGoal;
        }

        const prev = posRef.current;
        const next = step(prev, dir, dt, bounds, obstacles);
        const moved = Math.hypot(next.x - prev.x, next.y - prev.y);

        if (goal && target.current) {
          stuckFrames.current = moved < 0.3 ? stuckFrames.current + 1 : 0;
          if (stuckFrames.current > 18) {
            target.current = null;
            stuckFrames.current = 0;
            const h = goal.interact ? nearestHotspot(next, hotspots) : null;
            if (h && h.id === goal.interact) interactRef.current(h.id);
          }
        }

        if (moved > 0) {
          posRef.current = next;
          setPos(next);
          if (Math.abs(next.x - prev.x) > 0.2) setFacing(next.x > prev.x ? 1 : -1);
        }
        setMoving(moved > 0.2);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bounds, obstacles, hotspots]);

  /* ---------- Clic / toucher pour marcher ---------- */
  const toWorld = (e: ReactPointerEvent): Vec => {
    const rect = rootRef.current!.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / scale + camX, y: (e.clientY - rect.top) / scale };
  };
  const onFloorPointer = (e: ReactPointerEvent) => {
    audioEngine.autoStartAmbient();
    if (paused) return;
    const w = toWorld(e);
    target.current = {
      point: {
        x: Math.min(bounds.x2, Math.max(bounds.x1, w.x)),
        y: Math.min(bounds.y2, Math.max(bounds.y1, w.y)),
      },
    };
  };
  const walkTo = (id: string) => {
    const h = hotspots.find((s) => s.id === id);
    if (!h) return;
    if (nearRef.current?.id === id) {
      interact(id);
      return;
    }
    target.current = { point: { x: h.x, y: h.y }, interact: id };
  };

  const setPad = (dir: Vec) => () => {
    padDir.current = dir;
    target.current = null;
  };
  const releasePad = () => {
    padDir.current = { x: 0, y: 0 };
  };

  /* ---------- Rendu ---------- */
  const floorInfo = level === 0 ? null : getFloor(level);
  const popoScale = depthScale(pos.y, bounds);
  const promptLabel = (() => {
    if (!near) return null;
    if (near.id === 'elevator') return "Prendre l'ascenseur";
    if (near.id === 'card') return 'Voir la carte de Popo';
    if (near.id === 'clock') return impossible ? "Signaler l'horloge" : "Observer l'horloge";
    const room = rooms.find((r) => `door-${r.id}` === near.id);
    if (!room) return null;
    return doorStatus(room.id) === 'locked' ? `Déverrouiller : ${room.title}` : `Entrer : ${room.title}`;
  })();

  const sceneStyle = {
    width: layout.width,
    height: STAGE_H,
    transform: `scale(${scale}) translateX(${-camX}px)`,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`museum-map museum-map--level-${level}`}
      aria-label={level === 0 ? "Hall d'entrée de Boss Time" : `Galerie de l'étage ${level}`}
    >
      <svg width="0" height="0" className="map-defs" aria-hidden="true">
        <defs>
          <linearGradient id="marble" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6f8f7" />
            <stop offset="0.6" stopColor="#d9e4e2" />
            <stop offset="1" stopColor="#a9bfbd" />
          </linearGradient>
        </defs>
      </svg>

      <div className="map-scene" style={sceneStyle}>
        {/* Mur, verriere et corniche */}
        <div className="map-wall" style={{ height: WALL_BASE }}>
          <div className="map-wall__skylight" />
          <div className="map-wall__cornice" />
          <div className="map-wall__wainscot" />
        </div>

        {/* Sol de marbre (cliquable pour marcher) */}
        <div className="map-floor" style={{ top: WALL_BASE, height: STAGE_H - WALL_BASE }} onPointerDown={onFloorPointer}>
          {level === 0 && <div className="map-floor__carpet" style={{ left: layout.elevatorX - 110 }} />}
        </div>

        {layout.paintings.map((p, i) => (
          <div key={i} className={`map-painting map-painting--${p.art}`} style={{ left: p.x - p.w / 2, top: p.top, width: p.w, height: p.h }} aria-hidden="true">
            <span />
          </div>
        ))}

        {level === 0 && (
          <div className="map-hall-title" style={{ left: layout.elevatorX }}>
            <span className="map-hall-title__name">BOSS TIME</span>
            <span className="map-hall-title__tag">Le Musée des Réussites de l'Humanité</span>
          </div>
        )}

        {level === 0 && layout.clockX && (
          <button
            className="map-hotspot map-hotspot--clock"
            style={{ left: layout.clockX }}
            onClick={() => (impossible ? reportAnomaly(3) : walkTo('clock'))}
            aria-label={`Horloge du hall : ${dateLabel}`}
          >
            <HallClock now={now} impossible={impossible} dateLabel={dateLabel} />
          </button>
        )}

        {level === 0 && layout.cardX && (
          <button
            className={`map-hotspot map-card-frame ${near?.id === 'card' ? 'is-near' : ''}`}
            style={{ left: layout.cardX }}
            onClick={() => walkTo('card')}
            aria-label="Carte de présentation de Popo"
          >
            <span className="map-card-frame__card">
              <strong>Popo</strong>
              <em>Pingouin conservateur</em>
              <span className="map-card-frame__portrait">
                <PenguinGuide config={visitor.penguin} expression="proud" size={92} idPrefix="frame-popo-" title="Popo" />
              </span>
            </span>
          </button>
        )}

        {/* Ascenseur */}
        <button
          className={`map-elevator ${near?.id === 'elevator' ? 'is-near' : ''}`}
          style={{ left: layout.elevatorX }}
          onClick={() => walkTo('elevator')}
          aria-label="Ascenseur : changer d'étage"
        >
          <span className="map-elevator__indicator mono">{level === 0 ? 'H' : level}</span>
          <span className="map-elevator__doors" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>

        {/* Portes des salles */}
        {rooms.map((room, i) => {
          const status = doorStatus(room.id);
          const isNear = near?.id === `door-${room.id}`;
          return (
            <button
              key={room.id}
              className={`map-door map-door--${status} ${isNear ? 'is-near' : ''}`}
              style={{ left: layout.doors[i] }}
              onClick={() => walkTo(`door-${room.id}`)}
              aria-label={`Porte ${room.position} : ${room.title}, ${STATUS_LABEL[status]}`}
            >
              <span className="map-door__plaque">
                <span className="map-door__number mono">{String(room.id).padStart(2, '0')}</span>
                <span className="map-door__title">{room.title}</span>
                <span className="map-door__status">
                  <Icon name={status === 'locked' ? 'lock' : status === 'anomaly' ? 'alert' : status === 'visited' ? 'eye' : 'unlock'} size={12} />
                  {STATUS_LABEL[status]}
                </span>
              </span>
              <span className="map-door__arch" aria-hidden="true">
                <span className="map-door__leaf map-door__leaf--l" />
                <span className="map-door__leaf map-door__leaf--r" />
              </span>
            </button>
          );
        })}

        {/* Socles et statues : obstacles, ordonnes en profondeur */}
        {layout.pedestals.map((p, i) => (
          <div key={i} className="map-pedestal" style={{ left: p.x, top: p.y + PEDESTAL_HALF.hy, zIndex: Math.round(p.y) }} aria-hidden="true">
            <span className={`map-pedestal__statue map-pedestal__statue--${p.kind}`}>
              <Statue kind={p.kind} />
            </span>
            <span className="map-pedestal__block" />
          </div>
        ))}

        {/* Popo */}
        <div
          className={`map-popo ${moving ? 'is-walking' : ''}`}
          style={{ left: pos.x, top: pos.y, zIndex: Math.round(pos.y) + 1, '--popo-scale': popoScale, '--popo-facing': facing } as CSSProperties}
        >
          <span className="map-popo__shadow" />
          <span className="map-popo__sprite">
            <PenguinGuide config={visitor.penguin} expression={ui.glitched ? 'glitched' : 'happy'} size={120} idPrefix="map-popo-" title="Popo" />
          </span>
        </div>
      </div>

      {/* Interface en verre */}
      <div className="map-ui map-ui--info glass">
        <span className="eyebrow">{floorInfo ? `Étage ${level} / ${floorInfo.period}` : "Hall d'entrée"}</span>
        <strong>{floorInfo ? floorInfo.title : 'Boss Time'}</strong>
      </div>

      {promptLabel && !paused && (
        <button className="map-ui map-ui--prompt glass" onClick={() => near && interact(near.id)}>
          <kbd>Entrée</kbd>
          {promptLabel}
        </button>
      )}

      <p className="map-ui map-ui--help glass">
        <kbd>ZQSD</kbd> ou <kbd>flèches</kbd> pour marcher, <kbd>Entrée</kbd> pour interagir, ou touchez le sol.
      </p>

      <div className="map-pad" aria-label="Commandes tactiles">
        <button aria-label="Avancer" className="map-pad__up" onPointerDown={setPad({ x: 0, y: -1 })} onPointerUp={releasePad} onPointerLeave={releasePad}>
          <Icon name="arrow-up" size={18} />
        </button>
        <button aria-label="Gauche" className="map-pad__left" onPointerDown={setPad({ x: -1, y: 0 })} onPointerUp={releasePad} onPointerLeave={releasePad}>
          <Icon name="arrow-left" size={18} />
        </button>
        <button aria-label="Droite" className="map-pad__right" onPointerDown={setPad({ x: 1, y: 0 })} onPointerUp={releasePad} onPointerLeave={releasePad}>
          <Icon name="arrow-right" size={18} />
        </button>
        <button aria-label="Reculer" className="map-pad__down" onPointerDown={setPad({ x: 0, y: 1 })} onPointerUp={releasePad} onPointerLeave={releasePad}>
          <Icon name="arrow-down" size={18} />
        </button>
      </div>

      {elevatorOpen && <ElevatorPanel level={level} onClose={() => setElevatorOpen(false)} />}

      {cardOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Carte de Popo" onClick={() => setCardOpen(false)}>
          <div className="map-card-modal" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && setCardOpen(false)}>
            <button className="btn btn--icon btn--ghost map-card-modal__close" onClick={() => setCardOpen(false)} aria-label="Fermer" autoFocus>
              <Icon name="close" size={16} />
            </button>
            <PopoProfileCard penguin={visitor.penguin} />
          </div>
        </div>
      )}

      {puzzleRoom && (
        <DoorLockPuzzle
          room={puzzleRoom}
          onSolved={() => {
            unlockDoor(puzzleRoom.id);
            setPuzzleRoom(null);
            go({ name: 'room', roomId: puzzleRoom.id });
          }}
          onCancel={() => setPuzzleRoom(null)}
        />
      )}
    </div>
  );
}

/* ---------- Selecteur d'etage : souris, fleches ou ZS, Entree, raccourcis T/H/1/2/3 ---------- */
type ElevatorStop = Level | 'roof';
interface ElevatorOption {
  level: ElevatorStop;
  key: string;
  title: string;
  detail: string;
  locked?: boolean;
}

export function ElevatorPanel({ level, onClose }: { level: ElevatorStop; onClose: () => void }) {
  const { go, doorStatus, visitor, say } = useMuseum();
  const options = useMemo<ElevatorOption[]>(() => {
    const visited = ROOMS.filter((r) => visitor.visitedDoors.includes(r.id)).length;
    const roofOpen = visited === ROOMS.length;
    return [
      {
        level: 'roof',
        key: 'T',
        title: 'Toit-terrasse',
        detail: roofOpen ? 'La fête des pingouins, en afro house' : `Fermé : ${visited}/${ROOMS.length} salles visitées`,
        locked: !roofOpen,
      },
      ...[...FLOORS].reverse().map((f) => {
        const done = roomsOfFloor(f.id as FloorId).filter((r) => ['visited', 'anomaly'].includes(doorStatus(r.id))).length;
        return { level: f.id as Level, key: String(f.id), title: f.title, detail: `${f.period} · ${done}/5 salles` };
      }),
      { level: 0 as Level, key: 'H', title: "Hall d'entrée", detail: 'Accueil et horloge du musée' },
    ];
  }, [doorStatus, visitor.visitedDoors]);
  const firstTarget = options.findIndex((o) => o.level === (level === 'roof' ? 3 : level === 0 ? 1 : level === 1 ? 0 : level - 1));
  const [sel, setSel] = useState(Math.max(0, firstTarget));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const travel = useCallback(
    (target: ElevatorStop) => {
      if (target === level) return;
      if (target === 'roof') {
        if (options[0].locked) say(`Le toit s'ouvre quand les ${ROOMS.length} salles ont été visitées. ${options[0].detail}.`, 'neutral');
        else go({ name: 'rooftop' });
        return;
      }
      if (target === 0) go({ name: 'hall', spawn: 'elevator' });
      else go({ name: 'corridor', floor: target as FloorId, spawn: 'elevator' });
    },
    [go, level, options, say],
  );

  useEffect(() => {
    refs.current[sel]?.focus({ preventScroll: true });
  }, [sel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.repeat && (k === 'enter' || k === ' ')) return;
      const move = (delta: number) => {
        e.preventDefault();
        setSel((i) => {
          let n = i;
          for (let step = 0; step < options.length; step++) {
            n = (n + delta + options.length) % options.length;
            if (options[n].level !== level) return n;
          }
          return i;
        });
      };
      if (k === 'escape') {
        e.preventDefault();
        onClose();
      } else if (k === 'arrowup' || k === 'z' || k === 'w') move(-1);
      else if (k === 'arrowdown' || k === 's') move(1);
      else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        travel(options[sel].level);
      } else {
        const shortcut = options.find((o) => o.key.toLowerCase() === k || (k === '0' && o.level === 0));
        if (shortcut && shortcut.level !== level) {
          e.preventDefault();
          travel(shortcut.level);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options, sel, level, onClose, travel]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="elevator-title" onClick={onClose}>
      <div className="map-elevator-panel panel" onClick={(e) => e.stopPropagation()}>
        <header>
          <span className="eyebrow">Ascenseur</span>
          <h2 id="elevator-title">Choisir un étage</h2>
          <p className="map-elevator-panel__hint">
            <kbd>↑</kbd> <kbd>↓</kbd> pour choisir, <kbd>Entrée</kbd> pour y aller, ou tapez <kbd>T</kbd> <kbd>H</kbd> <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>.
          </p>
        </header>
        <div className="map-elevator-panel__list" role="listbox" aria-label="Étages">
          {options.map((o, i) => {
            const here = o.level === level;
            return (
              <button
                key={o.key}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                role="option"
                aria-selected={i === sel}
                className={`map-elevator-panel__floor ${i === sel ? 'is-selected' : ''} ${o.locked ? 'is-locked' : ''} ${o.level === 'roof' ? 'is-roof' : ''}`}
                disabled={here}
                onMouseEnter={() => !here && setSel(i)}
                onClick={() => travel(o.level)}
              >
                <span className="map-elevator-panel__num">{o.key}</span>
                <span className="map-elevator-panel__body">
                  <strong>{o.title}</strong>
                  <span>{o.detail}</span>
                </span>
                {here ? (
                  <span className="chip">Vous êtes ici</span>
                ) : (
                  <Icon name={o.locked ? 'lock' : o.level === 0 ? 'arrow-down' : o.level === 'roof' ? 'arrow-up' : 'arrow-right'} size={16} />
                )}
              </button>
            );
          })}
        </div>
        <button className="btn btn--ghost" onClick={onClose}>
          Rester ici <kbd className="map-elevator-panel__esc">Échap</kbd>
        </button>
      </div>
    </div>
  );
}
