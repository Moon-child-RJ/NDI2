import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useMuseum } from '../../state/MuseumContext';
import { PenguinGuide } from '../visual-novel/PenguinGuide';
import { Icon } from '../common/Icon';
import {
  collectSurfaces,
  stepBody,
  updateFragments,
  type Body,
  type Fragment,
  type InputState,
  type Surface,
} from '../../engine/domPhysics';
import './games.css';

/* =====================================================================
   Defi ESIEA "Le pingouin prend la page" : Tux-46 sort de sa boite de
   dialogue et devient un personnage pilotable sur les vraies balises
   HTML du conteneur (titres = plateformes, boutons = ressorts,
   asides = echelles, paragraphes = Fragments de Memoire).
   ===================================================================== */

interface PenguinDomGameProps {
  containerRef: RefObject<HTMLElement>;
  onExit: () => void;
}

const SPRITE_W = 46;
const SPRITE_H = 56;
const SURFACE_REFRESH_MS = 250;

const KEYMAP: Record<string, keyof InputState> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyA: 'left',
  KeyQ: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyZ: 'up',
  KeyS: 'down',
  Space: 'jump',
};

let fragmentSeq = 1;

export function PenguinDomGame({ containerRef, onExit }: PenguinDomGameProps) {
  const { visitor, addFragment, notify } = useMuseum();
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [pose, setPose] = useState({ x: 40, y: 0, facing: 1 as 1 | -1, moving: false, airborne: false });
  const [fragments, setFragments] = useState<Fragment[]>([]);
  const [collected, setCollected] = useState(0);

  const input = useRef<InputState>({ left: false, right: false, up: false, down: false, jump: false });
  const addFragmentRef = useRef(addFragment);
  addFragmentRef.current = addFragment;
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  useEffect(() => {
    setContainer(containerRef.current);
  }, [containerRef]);

  /* Clavier */
  useEffect(() => {
    const handle = (pressed: boolean) => (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Escape' && pressed) {
        onExitRef.current();
        return;
      }
      const key = KEYMAP[e.code];
      if (!key) return;
      e.preventDefault();
      input.current[key] = pressed;
    };
    const down = handle(true);
    const up = handle(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /* Boucle de simulation */
  useEffect(() => {
    if (!container) return;
    const struck = new WeakSet<Element>();
    let surfaces: Surface[] = collectSurfaces(container);
    let lastRefresh = performance.now();
    const startTop = Math.max(0, window.scrollY - (container.getBoundingClientRect().top + window.scrollY) + 80);
    const body: Body = { x: 40, y: startTop, vx: 0, vy: 0, w: SPRITE_W, h: SPRITE_H, onGround: false, climbing: false, facing: 1 };
    let liveFragments: Fragment[] = [];
    let last = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (now - lastRefresh > SURFACE_REFRESH_MS) {
        surfaces = collectSurfaces(container);
        lastRefresh = now;
      }
      const bounds = { width: container.clientWidth, height: container.clientHeight };
      const events = stepBody(body, input.current, surfaces, bounds, dt, struck);

      for (const ev of events) {
        if (ev.type === 'spring') {
          ev.el.classList.add('dom-game__sprung');
          window.setTimeout(() => ev.el.classList.remove('dom-game__sprung'), 300);
        }
        if (ev.type === 'memory') {
          ev.el.classList.add('dom-game__struck');
          liveFragments = [...liveFragments, { id: fragmentSeq++, x: ev.x, y: ev.y, vy: -80, born: now }];
        }
      }

      const res = updateFragments(liveFragments, body, dt);
      if (res.collected.length > 0) {
        res.collected.forEach(() => addFragmentRef.current());
        setCollected((c) => c + res.collected.length);
        notifyRef.current('Fragment de Mémoire récupéré', 'success');
      }
      liveFragments = res.alive;
      setFragments(liveFragments);
      setPose({
        x: body.x,
        y: body.y,
        facing: body.facing,
        moving: Math.abs(body.vx) > 1,
        airborne: !body.onGround && !body.climbing,
      });

      // La camera suit le pingouin quand le conteneur est plus haut que l'ecran
      const absTop = container.getBoundingClientRect().top + window.scrollY + body.y;
      const viewTop = window.scrollY + 120;
      const viewBottom = window.scrollY + window.innerHeight - 260;
      if (absTop < viewTop) window.scrollTo({ top: absTop - 120 });
      else if (absTop > viewBottom) window.scrollTo({ top: absTop - window.innerHeight + 260 });

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      container.querySelectorAll('.dom-game__struck').forEach((el) => el.classList.remove('dom-game__struck'));
    };
  }, [container]);

  /* Commandes tactiles */
  const hold = (key: keyof InputState) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      e.preventDefault();
      input.current[key] = true;
    },
    onPointerUp: () => (input.current[key] = false),
    onPointerLeave: () => (input.current[key] = false),
  });

  if (!container) return null;

  return (
    <>
      {createPortal(
        <div className="dom-game__layer" data-dom-ignore aria-hidden="true">
          {fragments.map((f) => (
            <span key={f.id} className="dom-game__fragment" style={{ transform: `translate(${f.x}px, ${f.y}px)` }}>
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#5ee7ff" />
              </svg>
            </span>
          ))}
          <div
            className={`dom-game__penguin ${pose.moving ? 'is-moving' : ''} ${pose.airborne ? 'is-airborne' : ''}`}
            style={{ transform: `translate(${pose.x}px, ${pose.y}px)` }}
          >
            <div style={{ transform: `scaleX(${pose.facing})` }}>
              <PenguinGuide config={visitor.penguin} expression={pose.airborne ? 'happy' : 'proud'} size={SPRITE_W} idPrefix="dom-" />
            </div>
          </div>
        </div>,
        container,
      )}
      <div className="dom-game__hud panel" data-dom-ignore role="region" aria-label="Commandes du pingouin">
        <div className="dom-game__hud-row">
          <span className="eyebrow">Tux-46 prend la page</span>
          <button className="btn btn--ghost btn--sm" onClick={onExit}>
            <Icon name="close" size={14} /> Rappeler Tux-46
          </button>
        </div>
        <p className="dom-game__keys">
          <kbd>Flèches</kbd> ou <kbd>ZQSD</kbd> pour bouger, <kbd>Espace</kbd> pour sauter, <kbd>Haut</kbd> sur une colonne pour grimper.
          Les titres portent, les boutons propulsent, les paragraphes libèrent des souvenirs.
        </p>
        <p className="dom-game__score mono">
          Fragments cette session : {collected} / total : {visitor.memoryFragments}
          {visitor.secretArchiveUnlocked && ' / archive secrète débloquée'}
        </p>
        <div className="dom-game__pad">
          <button className="btn btn--ghost btn--icon" {...hold('left')} aria-label="Gauche">
            <Icon name="arrow-left" />
          </button>
          <button className="btn btn--ghost btn--icon" {...hold('up')} aria-label="Grimper">
            <Icon name="arrow-up" />
          </button>
          <button className="btn btn--ghost btn--icon" {...hold('right')} aria-label="Droite">
            <Icon name="arrow-right" />
          </button>
          <button className="btn btn--holo btn--sm" {...hold('jump')} aria-label="Sauter">
            Sauter
          </button>
        </div>
      </div>
    </>
  );
}
