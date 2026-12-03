import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { fetchLeaderboard, submitScore } from '../../services/api';
import {
  MAZE_RULES,
  createMaze,
  doorColorAt,
  finalScore,
  fireLaser,
  isInverted,
  moveDrone,
  tick,
  type Dir,
  type MazeEvent,
  type MazeState,
} from '../../engine/mazeEngine';
import type { MazeScore } from '../../types/museum';
import { EmptyState } from '../brandak/EmptyState';
import { Icon } from '../common/Icon';
import './games.css';

/* =====================================================================
   Defi LaserGame Evolution : Le Dedale des Archives Perdues.
   Labyrinthe 2D sur <canvas>, portes a effets, murs destructibles au
   laser, chronometre et classement persistant (PostgreSQL).
   ===================================================================== */

type Phase = 'ready' | 'playing' | 'won' | 'lost';

const CELL = 28;
const COLORS = {
  bg: '#06070c',
  floor: '#0d1020',
  wall: '#1a1f33',
  wallEdge: '#5ee7ff',
  cracked: '#2a2235',
  crack: '#d8b46a',
  blue: '#3da5ff',
  red: '#ff4d6d',
  violet: '#a77bff',
  mystery: '#8c8576',
  exit: '#6ee7a8',
  drone: '#5ee7ff',
  laser: '#ff2e88',
};

const KEY_DIR: Record<string, Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyZ: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyQ: 'left',
  KeyD: 'right',
};

interface Flash {
  x: number;
  y: number;
  color: string;
  until: number;
}

export function LaserMazeGame() {
  const { visitor, notify } = useMuseum();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<MazeState>(createMaze());
  const heldRef = useRef<Dir | null>(null);
  const moveCooldown = useRef(0);
  const beamRef = useRef<{ from: [number, number]; to: [number, number]; until: number } | null>(null);
  const flashesRef = useRef<Flash[]>([]);

  const [phase, setPhase] = useState<Phase>('ready');
  const [hud, setHud] = useState({ time: 0, points: 0, doors: 0, inverted: false, combo: false });
  const [log, setLog] = useState<string[]>([]);
  const [pseudo, setPseudo] = useState(visitor.username);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ rank: number; source: string } | null>(null);
  const [board, setBoard] = useState<{ scores: MazeScore[]; source: 'server' | 'local' } | null>(null);

  const pushLog = (line: string) => setLog((l) => [line, ...l].slice(0, 5));

  const loadBoard = useCallback(() => {
    fetchLeaderboard().then(setBoard);
  }, []);
  useEffect(loadBoard, [loadBoard]);

  const handleEvents = useCallback((events: MazeEvent[]) => {
    const now = performance.now();
    for (const ev of events) {
      switch (ev.type) {
        case 'door':
          if (ev.effect === 'bonus') pushLog(`Porte bleue : +${MAZE_RULES.bluePoints} pts et -${MAZE_RULES.blueTimeBonus} s`);
          if (ev.effect === 'invert') pushLog(`Porte rouge : commandes inversées ${MAZE_RULES.invertSeconds} s`);
          if (ev.effect === 'teleport') pushLog('Porte violette : téléportation vers un autre secteur');
          if (ev.door.color === 'mystery') pushLog("La porte grise n'était pas ce qu'elle paraissait...");
          break;
        case 'combo':
          pushLog(`Séquence de 3 portes bleues : +${MAZE_RULES.comboPoints} pts, les portes rouges virent au bleu`);
          break;
        case 'wall-destroyed':
          flashesRef.current.push({ x: ev.x, y: ev.y, color: COLORS.crack, until: now + 400 });
          pushLog(`Mur fissuré pulvérisé : +${MAZE_RULES.wallPoints} pts`);
          break;
        case 'wall-armored':
          flashesRef.current.push({ x: ev.x, y: ev.y, color: COLORS.red, until: now + 400 });
          pushLog(`Mur blindé : pénalité de ${MAZE_RULES.armoredPenalty} s`);
          break;
        case 'exit':
          setPhase('won');
          break;
        case 'timeout':
          setPhase('lost');
          break;
      }
    }
  }, []);

  const start = () => {
    stateRef.current = createMaze();
    beamRef.current = null;
    flashesRef.current = [];
    setLog([]);
    setSaved(null);
    setPhase('playing');
    canvasRef.current?.focus();
  };

  const shoot = useCallback(() => {
    const s = stateRef.current;
    const { hit, events } = fireLaser(s);
    if (hit) beamRef.current = { from: [s.drone.x, s.drone.y], to: [hit.x, hit.y], until: performance.now() + 160 };
    handleEvents(events);
  }, [handleEvents]);

  /* Clavier */
  useEffect(() => {
    if (phase !== 'playing') return;
    const down = (e: KeyboardEvent) => {
      if (KEY_DIR[e.code]) {
        e.preventDefault();
        heldRef.current = KEY_DIR[e.code];
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) shoot();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (KEY_DIR[e.code] && heldRef.current === KEY_DIR[e.code]) heldRef.current = null;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [phase, shoot]);

  /* Boucle de jeu et rendu */
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const s0 = stateRef.current;
    canvas.width = s0.cols * CELL * devicePixelRatio;
    canvas.height = s0.rows * CELL * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current;

      if (phase === 'playing') {
        handleEvents(tick(s, dt));
        moveCooldown.current -= dt;
        if (heldRef.current && moveCooldown.current <= 0) {
          handleEvents(moveDrone(s, heldRef.current));
          moveCooldown.current = 1 / MAZE_RULES.droneSpeed;
        }
        hudTimer += dt;
        if (hudTimer > 0.1) {
          hudTimer = 0;
          setHud({
            time: s.elapsed,
            points: s.points,
            doors: s.doorsCrossed,
            inverted: isInverted(s),
            combo: s.elapsed < s.comboUntil,
          });
        }
      }
      draw(ctx, s, now);
      raf = requestAnimationFrame(frame);
    };

    const draw = (c: CanvasRenderingContext2D, s: MazeState, now: number) => {
      c.fillStyle = COLORS.bg;
      c.fillRect(0, 0, s.cols * CELL, s.rows * CELL);

      for (let y = 0; y < s.rows; y++) {
        for (let x = 0; x < s.cols; x++) {
          const tile = s.tiles[y][x];
          const px = x * CELL;
          const py = y * CELL;
          if (tile === 'floor') {
            c.fillStyle = COLORS.floor;
            c.fillRect(px, py, CELL, CELL);
            c.fillStyle = 'rgba(94,231,255,0.05)';
            c.fillRect(px + CELL / 2 - 1, py + CELL / 2 - 1, 2, 2);
          } else if (tile === 'wall') {
            c.fillStyle = COLORS.wall;
            c.fillRect(px, py, CELL, CELL);
            c.strokeStyle = 'rgba(94,231,255,0.25)';
            c.lineWidth = 1;
            c.strokeRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1);
          } else {
            c.fillStyle = COLORS.cracked;
            c.fillRect(px, py, CELL, CELL);
            c.strokeStyle = COLORS.crack;
            c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(px + 6, py + 4);
            c.lineTo(px + 13, py + 12);
            c.lineTo(px + 9, py + 18);
            c.lineTo(px + 18, py + 24);
            c.moveTo(px + 13, py + 12);
            c.lineTo(px + 22, py + 9);
            c.stroke();
          }
        }
      }

      // Sortie
      const pulse = 0.6 + 0.4 * Math.sin(now / 250);
      c.save();
      c.shadowColor = COLORS.exit;
      c.shadowBlur = 16 * pulse;
      c.strokeStyle = COLORS.exit;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(s.exit.x * CELL + CELL / 2, s.exit.y * CELL + CELL / 2, CELL / 3, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      // Portes
      for (const d of s.doors) {
        if (d.used) continue;
        const color = doorColorAt(d, s);
        const hex = COLORS[color];
        const px = d.x * CELL;
        const py = d.y * CELL;
        c.save();
        c.shadowColor = hex;
        c.shadowBlur = 12;
        c.fillStyle = hex;
        c.globalAlpha = 0.85;
        c.beginPath();
        c.roundRect(px + 6, py + 3, CELL - 12, CELL - 6, [8, 8, 2, 2]);
        c.fill();
        c.restore();
        c.fillStyle = '#06070c';
        c.font = '700 12px JetBrains Mono, monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        if (color === 'mystery') c.fillText('?', px + CELL / 2, py + CELL / 2 + 1);
        if (d.cycling) {
          c.strokeStyle = '#f3ecdd';
          c.lineWidth = 1.5;
          c.beginPath();
          const remain = 1 - (s.elapsed % MAZE_RULES.cycleSeconds) / MAZE_RULES.cycleSeconds;
          c.arc(px + CELL / 2, py + CELL / 2, CELL / 2 - 1, -Math.PI / 2, -Math.PI / 2 + remain * Math.PI * 2);
          c.stroke();
        }
      }

      // Impacts
      flashesRef.current = flashesRef.current.filter((f) => f.until > now);
      for (const f of flashesRef.current) {
        c.fillStyle = f.color;
        c.globalAlpha = (f.until - now) / 400;
        c.fillRect(f.x * CELL, f.y * CELL, CELL, CELL);
        c.globalAlpha = 1;
      }

      // Laser
      const beam = beamRef.current;
      if (beam && beam.until > now) {
        c.save();
        c.strokeStyle = COLORS.laser;
        c.shadowColor = COLORS.laser;
        c.shadowBlur = 14;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(beam.from[0] * CELL + CELL / 2, beam.from[1] * CELL + CELL / 2);
        c.lineTo(beam.to[0] * CELL + CELL / 2, beam.to[1] * CELL + CELL / 2);
        c.stroke();
        c.restore();
      }

      // Drone
      const dx = s.drone.px * CELL + CELL / 2;
      const dy = s.drone.py * CELL + CELL / 2;
      c.save();
      c.shadowColor = isInverted(s) ? COLORS.red : COLORS.drone;
      c.shadowBlur = 18;
      c.fillStyle = isInverted(s) ? COLORS.red : COLORS.drone;
      c.beginPath();
      c.arc(dx, dy, CELL / 3, 0, Math.PI * 2);
      c.fill();
      c.restore();
      const angle = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[s.drone.facing];
      c.fillStyle = '#06070c';
      c.beginPath();
      c.moveTo(dx + Math.cos(angle) * 8, dy + Math.sin(angle) * 8);
      c.lineTo(dx + Math.cos(angle + 2.4) * 6, dy + Math.sin(angle + 2.4) * 6);
      c.lineTo(dx + Math.cos(angle - 2.4) * 6, dy + Math.sin(angle - 2.4) * 6);
      c.fill();
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, handleEvents]);

  const score = phase === 'won' ? finalScore(stateRef.current) : 0;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const name = pseudo.trim().slice(0, 24);
    if (!name || saving) return;
    setSaving(true);
    const res = await submitScore(name, score, Math.round(stateRef.current.elapsed * 10) / 10);
    setSaved(res);
    setSaving(false);
    notify(`Score enregistré : rang ${res.rank}`, 'success');
    loadBoard();
  };

  const hold = (dir: Dir) => ({
    onPointerDown: () => (heldRef.current = dir),
    onPointerUp: () => (heldRef.current = null),
    onPointerLeave: () => heldRef.current === dir && (heldRef.current = null),
  });

  const remaining = Math.max(0, MAZE_RULES.timeLimit - hud.time);

  return (
    <div className="maze">
      <div className="maze__main">
        <div className="maze__hud">
          <span className={`maze__stat ${remaining < 30 ? 'is-urgent' : ''}`}>
            <Icon name="clock" size={14} /> <span className="mono">{remaining.toFixed(1)} s</span>
          </span>
          <span className="maze__stat">
            <Icon name="trophy" size={14} /> <span className="mono">{hud.points} pts</span>
          </span>
          <span className="maze__stat">
            <Icon name="door" size={14} /> <span className="mono">{hud.doors} portes</span>
          </span>
          {hud.inverted && <span className="maze__stat is-danger">Commandes inversées</span>}
          {hud.combo && <span className="maze__stat is-combo">Séquence bleue active</span>}
        </div>

        <div className="maze__canvas-wrap">
          <canvas
            ref={canvasRef}
            className="maze__canvas"
            tabIndex={0}
            aria-label="Labyrinthe laser. Flèches pour se déplacer, Espace pour tirer."
            onClick={() => phase === 'playing' && shoot()}
          />
          {phase !== 'playing' && (
            <div className="maze__overlay">
              {phase === 'ready' && (
                <>
                  <h3>Récupérez les archives perdues</h3>
                  <p>Atteignez la sortie verte en {MAZE_RULES.timeLimit} secondes en franchissant un maximum de portes.</p>
                  <button className="btn btn--primary" onClick={start}>
                    <Icon name="play" size={16} /> Lancer le drone
                  </button>
                </>
              )}
              {phase === 'lost' && (
                <>
                  <h3>Archives perdues</h3>
                  <p>Le chronomètre a eu raison du drone. Les archives se sont dispersées à nouveau.</p>
                  <button className="btn btn--primary" onClick={start}>
                    <Icon name="refresh" size={16} /> Réessayer
                  </button>
                </>
              )}
              {phase === 'won' && (
                <>
                  <h3>Sortie atteinte</h3>
                  <p className="maze__final mono">
                    {score} pts / {stateRef.current.elapsed.toFixed(1)} s / {stateRef.current.doorsCrossed} portes /{' '}
                    {stateRef.current.wallsDestroyed} murs détruits
                  </p>
                  {saved ? (
                    <p>
                      Score enregistré au rang <strong>{saved.rank}</strong>
                      {saved.source === 'local' ? ' (classement local, serveur injoignable)' : ''}.
                    </p>
                  ) : (
                    <form className="maze__form" onSubmit={save}>
                      <label htmlFor="maze-pseudo" className="sr-only">
                        Pseudonyme
                      </label>
                      <input
                        id="maze-pseudo"
                        value={pseudo}
                        onChange={(e) => setPseudo(e.target.value)}
                        maxLength={24}
                        placeholder="Pseudonyme"
                        className="maze__input"
                      />
                      <button className="btn btn--primary" disabled={!pseudo.trim() || saving}>
                        {saving ? 'Envoi...' : 'Enregistrer'}
                      </button>
                    </form>
                  )}
                  <button className="btn btn--ghost btn--sm" onClick={start}>
                    <Icon name="refresh" size={14} /> Rejouer
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="maze__pad" aria-label="Commandes tactiles">
          <button className="btn btn--ghost btn--icon" {...hold('left')} aria-label="Gauche">
            <Icon name="arrow-left" />
          </button>
          <button className="btn btn--ghost btn--icon" {...hold('up')} aria-label="Haut">
            <Icon name="arrow-up" />
          </button>
          <button className="btn btn--ghost btn--icon" {...hold('down')} aria-label="Bas">
            <Icon name="arrow-down" />
          </button>
          <button className="btn btn--ghost btn--icon" {...hold('right')} aria-label="Droite">
            <Icon name="arrow-right" />
          </button>
          <button className="btn btn--holo btn--sm" onClick={shoot} aria-label="Tir laser">
            Laser
          </button>
        </div>

        <ul className="maze__log" aria-live="polite">
          {log.map((line, i) => (
            <li key={`${line}-${i}`}>{line}</li>
          ))}
        </ul>
      </div>

      <aside className="maze__side">
        <section className="maze__legend panel">
          <h3>Légende</h3>
          <ul>
            <li><i style={{ background: COLORS.blue }} /> Porte bleue : bonus de temps et de points</li>
            <li><i style={{ background: COLORS.red }} /> Porte rouge : commandes inversées 5 s</li>
            <li><i style={{ background: COLORS.violet }} /> Porte violette : téléportation</li>
            <li><i style={{ background: COLORS.mystery }} /> Porte grise : effet inconnu</li>
            <li><i className="is-ring" /> Anneau : la porte change d'état toutes les 4 s</li>
            <li><i style={{ background: COLORS.crack }} /> Mur fissuré : destructible au laser</li>
            <li><i style={{ background: COLORS.wall, border: '1px solid #5ee7ff' }} /> Mur blindé : tir = +3 s</li>
          </ul>
          <p className="maze__tip">Astuce : trois portes bleues d'affilée déclenchent une séquence spéciale.</p>
        </section>

        <section className="maze__board panel">
          <header>
            <h3>
              <Icon name="trophy" size={18} /> Top 10
            </h3>
            {board?.source === 'local' && <span className="chip">local</span>}
          </header>
          {!board || board.scores.length === 0 ? (
            <EmptyState art="leaderboard" title="Podium vide" text="Personne n'a encore retrouvé les archives. Soyez le premier nom gravé ici." />
          ) : (
            <ol className="maze__scores">
              {board.scores.map((s, i) => (
                <li key={s.id} className={i < 3 ? `is-top is-top-${i + 1}` : ''}>
                  <span className="mono maze__rank">{i + 1}</span>
                  <span className="maze__name">{s.username}</span>
                  <span className="mono">{s.score}</span>
                  <span className="mono maze__time">{s.timeSeconds.toFixed(1)} s</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </div>
  );
}
