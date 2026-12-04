import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { audioEngine } from '../../services/audioEngine';
import { cameraX, depthScale, directionTo, nearestHotspot, step, type Box, type Hotspot, type Vec } from '../../engine/mapMovement';

/* =====================================================================
   Deplacement de Popo dans une scene de 720 unites de haut (salles
   jouables et rooftop). Meme logique que la map du musee : ZQSD ou
   fleches, clic sur le sol, croix tactile, Entree pour interagir.
   Le clavier n'est ecoute que lorsque la scene est visible a l'ecran,
   pour ne pas voler les touches des jeux places sous la scene.
   ===================================================================== */

export const STAGE_H = 720;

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
const inOverlay = (el: EventTarget | null) =>
  el instanceof HTMLElement && !!el.closest('.modal-backdrop, .dialogue__choices, .dialogue__choice, [data-conversation]');

interface WalkerOptions {
  width: number;
  bounds: Box;
  obstacles: Box[];
  hotspots: Hotspot[];
  spawn: Vec;
  paused: boolean;
  onInteract: (id: string) => void;
  /** Musique a lancer au premier geste (par defaut : jazz du musee) */
  autoStart?: () => void;
  /** Entree reservee a autre chose (discussion en cours) */
  enterBlocked?: boolean;
}

export function useWalker({ width, bounds, obstacles, hotspots, spawn, paused, onInteract, autoStart, enterBlocked = false }: WalkerOptions) {
  const enterBlockedRef = useRef(enterBlocked);
  enterBlockedRef.current = enterBlocked;
  const [pos, setPos] = useState<Vec>(spawn);
  const [moving, setMoving] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [viewport, setViewport] = useState({ w: 1280, h: 640 });
  const [visible, setVisible] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<Vec>(spawn);
  const keys = useRef(new Set<string>());
  const padDir = useRef<Vec>({ x: 0, y: 0 });
  const target = useRef<{ point: Vec; interact?: string } | null>(null);
  const stuck = useRef(0);

  const active = !paused && visible;
  const activeRef = useRef(active);
  activeRef.current = active;
  const interactRef = useRef(onInteract);
  interactRef.current = onInteract;
  const startRef = useRef(autoStart ?? (() => audioEngine.autoStartAmbient()));
  startRef.current = autoStart ?? (() => audioEngine.autoStartAmbient());

  /* Taille et visibilite de la scene */
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setViewport({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.45), { threshold: [0, 0.45, 1] });
    io.observe(el);
    // Le focus clavier d'un element hors champ ne doit pas faire defiler la scene : la camera s'en charge
    const lockScroll = () => {
      el.scrollLeft = 0;
      el.scrollTop = 0;
    };
    el.addEventListener('scroll', lockScroll);
    return () => {
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('scroll', lockScroll);
    };
  }, []);

  const scale = viewport.h / STAGE_H;
  const camX = cameraX(pos.x, width, viewport.w / scale);
  const near = nearestHotspot(pos, hotspots);
  const nearRef = useRef(near);
  nearRef.current = near;

  /* Clavier */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!activeRef.current || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (KEY_DIRS[k]) {
        startRef.current();
        e.preventDefault();
        keys.current.add(k);
        target.current = null;
        return;
      }
      if (k === 'enter' && !enterBlockedRef.current && !inOverlay(e.target) && nearRef.current) {
        e.preventDefault();
        interactRef.current(nearRef.current.id);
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
    if (!active) {
      keys.current.clear();
      padDir.current = { x: 0, y: 0 };
    }
  }, [active]);

  /* Boucle de deplacement */
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (activeRef.current) {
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
          stuck.current = moved < 0.3 ? stuck.current + 1 : 0;
          if (stuck.current > 18) {
            target.current = null;
            stuck.current = 0;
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
      } else setMoving(false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bounds, obstacles, hotspots]);

  /* Clic / toucher sur le sol */
  const onFloorPointer = (e: ReactPointerEvent) => {
    startRef.current();
    if (paused) return;
    const rect = rootRef.current!.getBoundingClientRect();
    const w = { x: (e.clientX - rect.left) / scale + camX, y: (e.clientY - rect.top) / scale };
    target.current = {
      point: { x: Math.min(bounds.x2, Math.max(bounds.x1, w.x)), y: Math.min(bounds.y2, Math.max(bounds.y1, w.y)) },
    };
  };

  /* Marcher vers un point d'interet puis interagir */
  const walkTo = useCallback(
    (id: string) => {
      startRef.current();
      const h = hotspots.find((s) => s.id === id);
      if (!h) return;
      if (nearRef.current?.id === id) {
        interactRef.current(id);
        return;
      }
      target.current = { point: { x: h.x, y: h.y }, interact: id };
    },
    [hotspots],
  );

  const pad = (dir: Vec) => ({
    onPointerDown: () => {
      startRef.current();
      padDir.current = dir;
      target.current = null;
    },
    onPointerUp: () => {
      padDir.current = { x: 0, y: 0 };
    },
    onPointerLeave: () => {
      padDir.current = { x: 0, y: 0 };
    },
  });

  return {
    rootRef,
    pos,
    moving,
    facing,
    near,
    scale,
    camX,
    popoScale: depthScale(pos.y, bounds),
    onFloorPointer,
    walkTo,
    pad,
  };
}
