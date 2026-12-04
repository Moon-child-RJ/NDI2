import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { audioEngine } from '../../services/audioEngine';
import { ROOM_MUSIC } from '../../data/roomMusicData';
import { RoomAmbience } from './RoomAmbience';
import { useMuseum } from '../../state/MuseumContext';
import { GALLERIES, type Exhibit } from '../../data/galleryData';
import type { Room } from '../../types/museum';
import type { Box, Hotspot } from '../../engine/mapMovement';
import { PenguinGuide } from '../visual-novel/PenguinGuide';
import { Icon } from '../common/Icon';
import { STAGE_H, useWalker } from '../map/useWalker';
import { Artwork } from './Artwork';
import '../map/map.css';
import './rooms.css';

/* =====================================================================
   Salle jouable : Popo circule dans une salle a theme, entre les
   tableaux accroches aux murs et les vitrines posees au sol.
   - Entree (ou clic) devant une oeuvre : fiche detaillee
   - Borne "installation" : descend vers le contenu interactif de la
     salle (jeu, animation, artefact...)
   - Porte de gauche : retour a la galerie de l'etage
   ===================================================================== */

const WIDTH = 2400;
const WALL_BASE = 430;
const DOOR_Y = 470;
const BOUNDS: Box = { x1: 60, x2: WIDTH - 60, y1: 458, y2: 700 };
const EXIT_X = 150;
const KIOSK_X = 1440;
const WALL_SLOTS = [770, 1110, 1780, 2120];
const VITRINE_SLOTS = [{ x: 950, y: 612 }, { x: 1960, y: 612 }];
const VITRINE_HALF = { hx: 54, hy: 22 };

const seenKey = (roomId: number) => `boss-time:seen-${roomId}`;
const readSeen = (roomId: number): string[] => {
  try {
    const raw = JSON.parse(sessionStorage.getItem(seenKey(roomId)) ?? '[]');
    return Array.isArray(raw) ? raw.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
};

interface Placed {
  exhibit: Exhibit;
  x: number;
  y: number;
}

export function RoomGallery({ room, onOpenInstallation }: { room: Room; onOpenInstallation: () => void }) {
  const { visitor, ui, go, notify, adjustLucidity, reportAnomaly } = useMuseum();
  const isRave = room.kind === 'rave';

  /* Musique propre a la salle (la salle Rave garde sa hard-tech) */
  useEffect(() => {
    if (isRave) return;
    audioEngine.enterScene({ kind: 'room', id: room.id });
    return () => audioEngine.leaveScene();
  }, [isRave, room.id]);
  const gallery = GALLERIES[room.id];
  const [open, setOpen] = useState<Exhibit | null>(null);
  const [seen, setSeen] = useState<string[]>(() => readSeen(room.id));

  /* Placement des oeuvres : murs puis vitrines */
  const placed = useMemo(() => {
    const walls = gallery.exhibits.filter((e) => e.place === 'wall');
    const vitrines = gallery.exhibits.filter((e) => e.place === 'vitrine');
    return {
      walls: walls.slice(0, WALL_SLOTS.length).map<Placed>((exhibit, i) => ({ exhibit, x: WALL_SLOTS[i], y: DOOR_Y })),
      vitrines: vitrines.slice(0, VITRINE_SLOTS.length).map<Placed>((exhibit, i) => ({ exhibit, ...VITRINE_SLOTS[i] })),
    };
  }, [gallery]);

  const obstacles: Box[] = useMemo(
    () => placed.vitrines.map((v) => ({ x1: v.x - VITRINE_HALF.hx, x2: v.x + VITRINE_HALF.hx, y1: v.y - VITRINE_HALF.hy, y2: v.y + VITRINE_HALF.hy })),
    [placed],
  );
  const hotspots: Hotspot[] = useMemo(
    () => [
      { id: 'exit', x: EXIT_X, y: DOOR_Y, rangeX: 90, rangeY: 50 },
      { id: 'kiosk', x: KIOSK_X, y: DOOR_Y + 10, rangeX: 110, rangeY: 60 },
      ...placed.walls.map((w) => ({ id: `art-${w.exhibit.id}`, x: w.x, y: DOOR_Y, rangeX: 110, rangeY: 60 })),
      ...placed.vitrines.map((v) => ({ id: `art-${v.exhibit.id}`, x: v.x, y: v.y + VITRINE_HALF.hy + 22, rangeX: 90, rangeY: 34 })),
    ],
    [placed],
  );

  const exhibitById = useCallback((id: string) => gallery.exhibits.find((e) => `art-${e.id}` === id) ?? null, [gallery]);

  const interact = useCallback(
    (id: string) => {
      if (id === 'exit') go({ name: 'corridor', floor: room.floor, spawn: `door-${room.id}` });
      else if (id === 'kiosk') onOpenInstallation();
      else {
        const ex = exhibitById(id);
        if (ex) setOpen(ex);
      }
    },
    [go, room, onOpenInstallation, exhibitById],
  );

  const paused = !!open || ui.mapOpen || ui.notebookOpen || ui.customizerOpen;
  const w = useWalker({ width: WIDTH, bounds: BOUNDS, obstacles, hotspots, spawn: { x: EXIT_X + 70, y: DOOR_Y + 40 }, paused, onInteract: interact, autoStart: () => audioEngine.autoStartScene() });

  /* Oeuvres observees : progression de la salle */
  useEffect(() => {
    if (!open || seen.includes(open.id)) return;
    const next = [...seen, open.id];
    setSeen(next);
    sessionStorage.setItem(seenKey(room.id), JSON.stringify(next));
    if (next.length === gallery.exhibits.length) {
      notify(`Salle explorée : les ${gallery.exhibits.length} oeuvres observées. Lucidité +5`, 'success');
      adjustLucidity(5);
    }
  }, [open, seen, room.id, gallery.exhibits.length, notify, adjustLucidity]);

  /* Fermeture de la fiche au clavier */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const near = w.near;
  const promptLabel = (() => {
    if (!near) return null;
    if (near.id === 'exit') return `Sortir vers la galerie de l'étage ${room.floor}`;
    if (near.id === 'kiosk') return `Ouvrir : ${gallery.installation}`;
    const ex = exhibitById(near.id);
    return ex ? `Observer : ${ex.title}` : null;
  })();

  const t = gallery.theme;
  const stageStyle = {
    '--room-wall': t.wall,
    '--room-wall-dark': t.wallDark,
    '--room-accent': t.accent,
  } as CSSProperties;
  const sceneStyle = { width: WIDTH, height: STAGE_H, transform: `scale(${w.scale}) translateX(${-w.camX}px)` } as CSSProperties;

  return (
    <section
      ref={w.rootRef}
      className={`room-stage museum-map room-stage--${t.decor} ${t.light ? 'room-stage--light' : ''}`}
      style={stageStyle}
      aria-label={`Salle ${room.title} : déplacez Popo pour observer les oeuvres`}
    >
      <div className="map-scene" style={sceneStyle}>
        <div className={`room-wall room-wall--${t.decor}`} style={{ height: WALL_BASE }}>
          <span className="room-wall__decor" />
          <span className="room-wall__rail" />
        </div>
        <div className={`room-floor room-floor--${t.floor}`} style={{ top: WALL_BASE, height: STAGE_H - WALL_BASE }} onPointerDown={w.onFloorPointer} />

        {/* Titre peint au mur */}
        <div className="room-title" style={{ left: 450 }}>
          <span className="room-title__year mono">{room.year}</span>
          <span className="room-title__name">{room.title}</span>
          <span className="room-title__sub">{room.subtitle}</span>
        </div>

        {/* Porte de sortie */}
        <button
          className={`room-exit ${near?.id === 'exit' ? 'is-near' : ''}`}
          style={{ left: EXIT_X }}
          onClick={() => w.walkTo('exit')}
          aria-label={`Sortir vers la galerie de l'étage ${room.floor}`}
        >
          <span className="room-exit__sign">
            <Icon name="arrow-left" size={12} /> Sortie
          </span>
          <span className="room-exit__arch" aria-hidden="true" />
        </button>

        {/* Tableaux */}
        {placed.walls.map(({ exhibit, x }) => (
          <button
            key={exhibit.id}
            className={`room-frame ${near?.id === `art-${exhibit.id}` ? 'is-near' : ''} ${seen.includes(exhibit.id) ? 'is-seen' : ''}`}
            style={{ left: x }}
            onClick={() => w.walkTo(`art-${exhibit.id}`)}
            aria-label={`Oeuvre : ${exhibit.title}, ${exhibit.year}`}
          >
            <span className="room-frame__spot" aria-hidden="true" />
            <span className="room-frame__canvas">
              <Artwork kind={exhibit.art} accent={t.accent} />
            </span>
            <span className="room-frame__label">
              <strong>{exhibit.title}</strong>
              <span className="mono">{exhibit.year}</span>
            </span>
          </button>
        ))}

        {/* Borne de l'installation */}
        <button
          className={`room-kiosk ${near?.id === 'kiosk' ? 'is-near' : ''}`}
          style={{ left: KIOSK_X }}
          onClick={() => w.walkTo('kiosk')}
          aria-label={`Installation : ${gallery.installation}`}
        >
          <span className="room-kiosk__screen">
            <span className="eyebrow">Installation</span>
            <strong>{gallery.installation}</strong>
            <span className="room-kiosk__cta">
              <Icon name="arrow-down" size={14} /> Découvrir
            </span>
          </span>
          <span className="room-kiosk__stand" aria-hidden="true" />
        </button>

        {/* Vitrines : obstacles */}
        {placed.vitrines.map(({ exhibit, x, y }) => (
          <button
            key={exhibit.id}
            className={`room-vitrine ${near?.id === `art-${exhibit.id}` ? 'is-near' : ''} ${seen.includes(exhibit.id) ? 'is-seen' : ''}`}
            style={{ left: x, top: y + VITRINE_HALF.hy, zIndex: Math.round(y) }}
            onClick={() => w.walkTo(`art-${exhibit.id}`)}
            aria-label={`Vitrine : ${exhibit.title}, ${exhibit.year}`}
          >
            <span className="room-vitrine__glass">
              <Artwork kind={exhibit.art} accent={t.accent} />
            </span>
            <span className="room-vitrine__base">
              <span className="mono">{exhibit.year}</span>
            </span>
          </button>
        ))}

        <RoomAmbience decor={t.decor} accent={t.accent} width={WIDTH} />

        {/* Popo (dans la salle Rave, cliquer sur Popo en plein bug signale l'anomalie 1) */}
        <div
          className={`map-popo ${w.moving ? 'is-walking' : ''} ${isRave ? 'is-clickable' : ''}`}
          onClick={isRave ? () => reportAnomaly(1) : undefined}
          title={isRave ? 'Popo ?' : undefined}
          style={{ left: w.pos.x, top: w.pos.y, zIndex: Math.round(w.pos.y) + 1, '--popo-scale': w.popoScale, '--popo-facing': w.facing } as CSSProperties}
        >
          <span className="map-popo__shadow" />
          <span className="map-popo__sprite">
            <PenguinGuide config={visitor.penguin} expression={ui.glitched ? 'glitched' : 'happy'} size={120} idPrefix="room-popo-" title="Popo" />
          </span>
        </div>
      </div>

      {/* Interface en verre */}
      <div className="map-ui map-ui--info glass">
        <span className="eyebrow">
          Étage {room.floor} · Salle {room.position} · {room.year}
        </span>
        <strong>{room.title}</strong>
        {ROOM_MUSIC[room.id] && (
          <span className="room-music">
            <Icon name="sound" size={12} /> {ROOM_MUSIC[room.id].style}
          </span>
        )}
        <span className="room-progress">
          <span className="room-progress__bar">
            <span style={{ width: `${(seen.length / gallery.exhibits.length) * 100}%` }} />
          </span>
          Oeuvres observées {seen.length}/{gallery.exhibits.length}
        </span>
      </div>

      {promptLabel && !paused && (
        <button className="map-ui map-ui--prompt glass" onClick={() => near && interact(near.id)}>
          <kbd>Entrée</kbd>
          {promptLabel}
        </button>
      )}

      <p className="map-ui map-ui--help glass">
        <kbd>ZQSD</kbd> ou <kbd>flèches</kbd> pour marcher, <kbd>Entrée</kbd> devant une oeuvre pour l'observer.
      </p>

      <div className="map-pad" aria-label="Commandes tactiles">
        <button aria-label="Avancer" className="map-pad__up" {...w.pad({ x: 0, y: -1 })}>
          <Icon name="arrow-up" size={18} />
        </button>
        <button aria-label="Gauche" className="map-pad__left" {...w.pad({ x: -1, y: 0 })}>
          <Icon name="arrow-left" size={18} />
        </button>
        <button aria-label="Droite" className="map-pad__right" {...w.pad({ x: 1, y: 0 })}>
          <Icon name="arrow-right" size={18} />
        </button>
        <button aria-label="Reculer" className="map-pad__down" {...w.pad({ x: 0, y: 1 })}>
          <Icon name="arrow-down" size={18} />
        </button>
      </div>

      {open && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="exhibit-title" onClick={() => setOpen(null)}>
          <article className="exhibit-sheet panel" style={stageStyle} onClick={(e) => e.stopPropagation()}>
            <div className="exhibit-sheet__art">
              <Artwork kind={open.art} accent={t.accent} title={open.title} />
            </div>
            <div className="exhibit-sheet__body">
              <span className="eyebrow">
                {open.place === 'wall' ? 'Tableau' : 'Vitrine'} · {room.title}
              </span>
              <h2 id="exhibit-title">{open.title}</h2>
              <span className="exhibit-sheet__year mono">{open.year}</span>
              <p>{open.text}</p>
              <aside className="exhibit-sheet__fact">
                <strong>Le saviez-vous ?</strong>
                <span>{open.fact}</span>
              </aside>
              <div className="exhibit-sheet__foot">
                <span className="exhibit-sheet__count">
                  Oeuvres observées {seen.length}/{gallery.exhibits.length}
                </span>
                <button className="btn btn--primary" onClick={() => setOpen(null)} autoFocus>
                  Continuer la visite
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
