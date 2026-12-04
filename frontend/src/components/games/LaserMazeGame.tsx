import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useMuseum } from '../../state/MuseumContext';
import { fetchLaserGhost, fetchLaserScores, submitLaserScore } from '../../services/api';
import { mazeSounds } from '../../services/mazeSounds';
import {
  RULES,
  createLaserMaze,
  displayedColor,
  finalScore,
  isBoosted,
  isInverted,
  isRevealed,
  sequenceProgress,
  shoot,
  update,
  type LaserMazeState,
  type MazeEvent,
  type Mode,
  type PlayerId,
  type Vec,
} from '../../engine/laserMaze';
import type { LaserGhost, LaserScore, PenguinConfig } from '../../types/museum';
import { PenguinGuide } from '../visual-novel/PenguinGuide';
import { EmptyState } from '../brandak/EmptyState';
import { Icon } from '../common/Icon';
import './laser-maze.css';

/* =====================================================================
   Defi LaserGame Evolution : Le Labyrinthe des Archives Oubliees.
   Carte 20 x 15 vue de dessus sur <canvas>. Le jeu (regles, collisions,
   score) vit dans engine/laserMaze.ts ; ce composant gere le clavier,
   le rendu, les sons, le classement et le replay fantome.
   Le style des murs et des sas se regle dans PALETTE et laser-maze.css.
   ===================================================================== */

const CELL = 32;
const W = RULES.cols * CELL;
const H = RULES.rows * CELL;

/** Couleurs du plateau : a modifier ici pour changer le design des murs et des sas. */
const PALETTE = {
  night: '#0a1430',
  floor: '#0f1d42',
  grid: 'rgba(100, 210, 255, 0.07)',
  marbleLight: '#dfe7f3',
  marbleDark: '#93a6c6',
  marbleEdge: '#64d2ff',
  border: '#17295a',
  borderEdge: '#d7b46a',
  armored: '#6f7f9f',
  rivet: '#e2bd72',
  cracked: '#1d2b55',
  crack: '#64d2ff',
  cyan: '#38e1ff',
  red: '#ff375f',
  violet: '#bf5af2',
  gold: '#ffd25a',
  scrambled: '#8b93a7',
  terminal: '#38e1ff',
  fragment: '#ffd25a',
  bot: '#ff5f6d',
  bolt: '#ff375f',
};

const SAS_LABEL = { cyan: 'Flux stable', red: 'Inversion cognitive', violet: 'Saut quantique', gold: 'Séquence secrète' } as const;
const SAS_TOAST = {
  cyan: '+150 points et accélération',
  red: 'Commandes inversées pendant 5 s !',
  violet: 'Saut quantique !',
  gold: '+50 points, la séquence progresse',
} as const;

type Phase = 'ready' | 'playing' | 'over';

/* ---------- Sprites des pingouins (SVG du guide -> image) ---------- */
function penguinImage(config: PenguinConfig, prefix: string): HTMLImageElement {
  const markup = renderToStaticMarkup(<PenguinGuide config={config} expression="happy" size={80} idPrefix={prefix} title="Pingouin" />).replace(
    '<svg ',
    '<svg xmlns="http://www.w3.org/2000/svg" ',
  );
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  return img;
}

/** Une image cassee ou pas encore chargee ferait planter drawImage et figerait la partie. */
const spriteReady = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

/* ---------- Clavier ---------- */
const KEYMAP: Record<Mode, Record<string, { player: PlayerId; dir?: Vec; shoot?: boolean }>> = {
  solo: {
    arrowup: { player: 1, dir: { x: 0, y: -1 } },
    arrowdown: { player: 1, dir: { x: 0, y: 1 } },
    arrowleft: { player: 1, dir: { x: -1, y: 0 } },
    arrowright: { player: 1, dir: { x: 1, y: 0 } },
    z: { player: 1, dir: { x: 0, y: -1 } },
    w: { player: 1, dir: { x: 0, y: -1 } },
    s: { player: 1, dir: { x: 0, y: 1 } },
    q: { player: 1, dir: { x: -1, y: 0 } },
    a: { player: 1, dir: { x: -1, y: 0 } },
    d: { player: 1, dir: { x: 1, y: 0 } },
    ' ': { player: 1, shoot: true },
  },
  duo: {
    arrowup: { player: 1, dir: { x: 0, y: -1 } },
    arrowdown: { player: 1, dir: { x: 0, y: 1 } },
    arrowleft: { player: 1, dir: { x: -1, y: 0 } },
    arrowright: { player: 1, dir: { x: 1, y: 0 } },
    enter: { player: 1, shoot: true },
    z: { player: 2, dir: { x: 0, y: -1 } },
    w: { player: 2, dir: { x: 0, y: -1 } },
    s: { player: 2, dir: { x: 0, y: 1 } },
    q: { player: 2, dir: { x: -1, y: 0 } },
    a: { player: 2, dir: { x: -1, y: 0 } },
    d: { player: 2, dir: { x: 1, y: 0 } },
    ' ': { player: 2, shoot: true },
  },
};

/** Un fantome n'est rejoue que si son trajet est exploitable. */
const validGhost = (g: LaserGhost | null): g is LaserGhost =>
  !!g && Array.isArray(g.ghostPath) && g.ghostPath.length > 1 && g.ghostPath.every((pt) => Array.isArray(pt) && pt.length === 2);

const P2_PENGUIN: PenguinConfig = { plumage: '#5b2a86', belly: '#f3ecdd', headwear: 'cap2006', accessory: 'holobadge' };

export function LaserMazeGame() {
  const { visitor, hush } = useMuseum();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const stateRef = useRef<LaserMazeState | null>(null);
  const staticLayer = useRef<{ canvas: HTMLCanvasElement; version: number } | null>(null);
  const held = useRef<Record<PlayerId, string[]>>({ 1: [], 2: [] });
  const padDir = useRef<Vec | null>(null);
  const ghostRef = useRef<LaserGhost | null>(null);

  const [phase, setPhase] = useState<Phase>('ready');
  const [gameId, setGameId] = useState(0);
  const [mode, setMode] = useState<Mode>('solo');
  const [showGhost, setShowGhost] = useState(true);
  const [ghost, setGhost] = useState<LaserGhost | null>(null);
  const [hud, setHud] = useState({ timeLeft: RULES.timeLimit, p1: 0, p2: 0, inv1: false, inv2: false, boost1: false, boost2: false, reveal: false, seq: 0 });
  const [toast, setToast] = useState<{ key: number; text: string; tone: string } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [board, setBoard] = useState<{ scores: LaserScore[]; source: 'server' | 'local' } | null>(null);
  const [name, setName] = useState(visitor.username);
  const [saved, setSaved] = useState<{ rank: number; source: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ winner: PlayerId | null; scores: { points: number; timeLeft: number; score: number }[]; timeout: boolean } | null>(null);

  const sprites = useMemo(
    () => ({
      1: penguinImage(visitor.penguin, 'lm-p1-'),
      2: penguinImage(P2_PENGUIN, 'lm-p2-'),
    }),
    [visitor.penguin],
  );

  const refreshBoard = useCallback(() => {
    void fetchLaserScores().then(setBoard);
    void fetchLaserGhost().then((g) => {
      setGhost(g);
    });
  }, []);
  useEffect(refreshBoard, [refreshBoard]);

  const notify = useCallback((text: string, tone: string) => {
    setToast({ key: Date.now() + Math.random(), text, tone });
  }, []);

  /* ---------- Reactions aux evenements du moteur ---------- */
  const handleEvents = useCallback(
    (events: MazeEvent[]) => {
      const s = stateRef.current;
      for (const e of events) {
        const who = s?.mode === 'duo' ? `J${e.type !== 'cycle' && e.type !== 'timeout' && e.type !== 'bot-fire' ? e.player : ''} : ` : '';
        switch (e.type) {
          case 'shoot':
            mazeSounds.laser();
            break;
          case 'wall-hit':
            mazeSounds.wallHit();
            break;
          case 'wall-break':
            mazeSounds.wallBreak();
            notify(`${who}Grille instable détruite, raccourci ouvert !`, 'cyan');
            break;
          case 'armored':
            mazeSounds.armored();
            notify(`${who}Marbre renforcé : surcharge, -3 s`, 'red');
            setFlash('armored');
            break;
          case 'bot-stun':
            mazeSounds.botStun();
            notify(`${who}Drone neutralisé 2 s`, 'cyan');
            break;
          case 'sas':
            if (e.color === 'cyan') mazeSounds.cyan();
            if (e.color === 'gold') mazeSounds.gold();
            if (e.color === 'red') {
              mazeSounds.alarm();
              setFlash('invert');
            }
            notify(`${who}${e.wasScrambled ? 'Sas brouillé ! ' : ''}${SAS_LABEL[e.color]} : ${SAS_TOAST[e.color]}`, e.color);
            break;
          case 'teleport':
            mazeSounds.teleport();
            setFlash('teleport');
            break;
          case 'reveal':
            mazeSounds.reveal();
            notify(`${who}Séquence secrète ! Tous les sas sont visibles et positifs 10 s, +500`, 'gold');
            setFlash('reveal');
            break;
          case 'fragment':
            mazeSounds.fragment();
            notify(`${who}Fragment de mémoire, +100`, 'gold');
            break;
          case 'hit':
            mazeSounds.hit();
            notify(`${who}Touché par un drone, -50`, 'red');
            setFlash('hit');
            break;
          case 'bot-fire':
            mazeSounds.botFire();
            break;
          case 'win':
            mazeSounds.victory();
            break;
          case 'timeout':
            mazeSounds.timeout();
            break;
        }
      }
    },
    [notify],
  );

  /* ---------- Rendu canvas ---------- */
  const drawStatic = useCallback((s: LaserMazeState): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = PALETTE.night;
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < s.rows; y++) {
      for (let x = 0; x < s.cols; x++) {
        const t = s.tiles[y][x];
        const px = x * CELL;
        const py = y * CELL;
        if (t === 'floor') {
          g.fillStyle = PALETTE.floor;
          g.fillRect(px, py, CELL, CELL);
          g.strokeStyle = PALETTE.grid;
          g.strokeRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1);
          continue;
        }
        if (t === 'border') {
          g.fillStyle = PALETTE.border;
          g.fillRect(px, py, CELL, CELL);
          g.fillStyle = 'rgba(215, 180, 106, 0.25)';
          g.fillRect(px, py + CELL - 2, CELL, 2);
          continue;
        }
        if (t === 'cracked') {
          // grille instable : fond sombre, barreaux cyan, fissures
          g.fillStyle = PALETTE.cracked;
          g.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
          g.strokeStyle = PALETTE.crack;
          g.globalAlpha = 0.65;
          g.lineWidth = 1.5;
          for (let i = 6; i < CELL; i += 7) {
            g.beginPath();
            g.moveTo(px + i, py + 3);
            g.lineTo(px + i, py + CELL - 3);
            g.stroke();
          }
          g.globalAlpha = 1;
          g.strokeStyle = '#ffffff';
          g.lineWidth = s.crackHp[y][x] < RULES.crackedHp ? 2 : 1;
          g.beginPath();
          g.moveTo(px + 6, py + 4);
          g.lineTo(px + 14, py + 14);
          g.lineTo(px + 10, py + 20);
          g.lineTo(px + 20, py + 28);
          if (s.crackHp[y][x] < RULES.crackedHp) {
            g.moveTo(px + 26, py + 5);
            g.lineTo(px + 18, py + 15);
            g.lineTo(px + 24, py + 22);
          }
          g.stroke();
          g.lineWidth = 1;
          continue;
        }
        // marbre holographique
        const grad = g.createLinearGradient(px, py, px + CELL, py + CELL);
        if (t === 'armored') {
          grad.addColorStop(0, '#9fb0cf');
          grad.addColorStop(1, PALETTE.armored);
        } else {
          grad.addColorStop(0, PALETTE.marbleLight);
          grad.addColorStop(1, PALETTE.marbleDark);
        }
        g.fillStyle = grad;
        g.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
        g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        g.beginPath();
        g.moveTo(px + 4, py + 22);
        g.quadraticCurveTo(px + 14, py + 12, px + 28, py + 16);
        g.stroke();
        g.fillStyle = PALETTE.marbleEdge;
        g.globalAlpha = 0.55;
        g.fillRect(px + 1, py + 1, CELL - 2, 2);
        g.globalAlpha = 1;
        if (t === 'armored') {
          g.strokeStyle = PALETTE.rivet;
          g.lineWidth = 2;
          g.strokeRect(px + 2, py + 2, CELL - 4, CELL - 4);
          g.lineWidth = 1;
          g.fillStyle = PALETTE.rivet;
          [
            [6, 6],
            [CELL - 6, 6],
            [6, CELL - 6],
            [CELL - 6, CELL - 6],
          ].forEach(([rx, ry]) => {
            g.beginPath();
            g.arc(px + rx, py + ry, 2, 0, Math.PI * 2);
            g.fill();
          });
        }
      }
    }
    return c;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const s = stateRef.current;
    if (!canvas || !s) return;
    const g = canvas.getContext('2d')!;
    const t = s.time;

    if (!staticLayer.current || staticLayer.current.version !== s.tilesVersion) {
      staticLayer.current = { canvas: drawStatic(s), version: s.tilesVersion };
    }
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.drawImage(staticLayer.current.canvas, 0, 0);

    // patrouilles des drones
    g.setLineDash([3, 5]);
    g.strokeStyle = 'rgba(255, 95, 109, 0.25)';
    for (const b of s.bots) {
      g.beginPath();
      if (b.axis === 'x') {
        g.moveTo(b.min * CELL, b.y * CELL);
        g.lineTo(b.max * CELL, b.y * CELL);
      } else {
        g.moveTo(b.x * CELL, b.min * CELL);
        g.lineTo(b.x * CELL, b.max * CELL);
      }
      g.stroke();
    }
    g.setLineDash([]);

    // terminal central
    const pulse = 0.5 + Math.sin(t * 3) * 0.5;
    g.save();
    g.shadowColor = PALETTE.terminal;
    g.shadowBlur = 16 + pulse * 10;
    g.strokeStyle = PALETTE.terminal;
    g.lineWidth = 2;
    [10, 16 + pulse * 6].forEach((r) => {
      g.beginPath();
      g.arc(s.terminal.x * CELL, s.terminal.y * CELL, r, 0, Math.PI * 2);
      g.stroke();
    });
    g.fillStyle = PALETTE.terminal;
    g.fillRect(s.terminal.x * CELL - 6, s.terminal.y * CELL - 6, 12, 12);
    g.restore();

    // sas temporels
    for (const sas of s.sas) {
      const shown = displayedColor(s, sas);
      const color = shown === 'scrambled' ? PALETTE.scrambled : PALETTE[shown];
      const cx = sas.x * CELL + CELL / 2;
      const cy = sas.y * CELL + CELL / 2;
      g.save();
      g.shadowColor = color;
      g.shadowBlur = shown === 'scrambled' ? 4 : 14;
      g.fillStyle = color;
      g.globalAlpha = 0.18;
      g.fillRect(sas.x * CELL + 2, sas.y * CELL + 2, CELL - 4, CELL - 4);
      g.globalAlpha = 1;
      if (sas.horizontal) {
        g.fillRect(cx - 3, sas.y * CELL + 2, 6, CELL - 4);
      } else {
        g.fillRect(sas.x * CELL + 2, cy - 3, CELL - 4, 6);
      }
      g.restore();
      if (shown === 'scrambled') {
        g.fillStyle = '#ffffff';
        g.font = '700 14px Inter, Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', cx, cy + 1);
      }
    }

    // fragments de memoire
    for (const f of s.fragments) {
      if (f.taken) continue;
      g.save();
      g.translate(f.x * CELL, f.y * CELL);
      g.rotate(t * 1.5);
      g.shadowColor = PALETTE.fragment;
      g.shadowBlur = 10;
      g.fillStyle = PALETTE.fragment;
      g.beginPath();
      g.moveTo(0, -7);
      g.lineTo(6, 0);
      g.lineTo(0, 7);
      g.lineTo(-6, 0);
      g.closePath();
      g.fill();
      g.restore();
    }

    // fantome holographique du recordman
    const ghostData = ghostRef.current;
    if (ghostData && s.mode === 'solo' && validGhost(ghostData)) {
      const idx = Math.min(ghostData.ghostPath.length - 1, Math.floor(t / RULES.ghostSampleSeconds));
      const [gx, gy] = ghostData.ghostPath[idx];
      g.save();
      g.globalAlpha = 0.38 + Math.sin(t * 6) * 0.06;
      g.shadowColor = PALETTE.cyan;
      g.shadowBlur = 12;
      if (spriteReady(sprites[1])) g.drawImage(sprites[1], gx * CELL - 15, gy * CELL - 18, 30, 36);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = PALETTE.cyan;
      g.globalAlpha = 0.35;
      g.fillRect(gx * CELL - 15, gy * CELL - 18, 30, 36);
      g.restore();
    }

    // drones et tirs lents
    for (const b of s.bots) {
      const stunned = t < b.stunnedUntil;
      g.save();
      g.translate(b.x * CELL, b.y * CELL);
      g.globalAlpha = stunned ? 0.45 + Math.sin(t * 30) * 0.2 : 1;
      g.fillStyle = '#1b2244';
      g.strokeStyle = PALETTE.bot;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 10, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = stunned ? PALETTE.scrambled : PALETTE.bot;
      g.shadowColor = PALETTE.bot;
      g.shadowBlur = stunned ? 0 : 10;
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    for (const bolt of s.bolts) {
      g.save();
      g.shadowColor = PALETTE.bolt;
      g.shadowBlur = 10;
      g.fillStyle = PALETTE.bolt;
      g.beginPath();
      g.arc(bolt.x * CELL, bolt.y * CELL, 4, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // rayons laser des joueurs
    for (const beam of s.beams) {
      g.save();
      const color = beam.kind === 'armored' ? PALETTE.red : PALETTE.cyan;
      g.strokeStyle = color;
      g.shadowColor = color;
      g.shadowBlur = 12;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(beam.x1 * CELL, beam.y1 * CELL);
      g.lineTo(beam.x2 * CELL, beam.y2 * CELL);
      g.stroke();
      if (beam.kind === 'armored') {
        // le marbre renvoie le rayon
        g.globalAlpha = 0.7;
        g.beginPath();
        g.moveTo(beam.x2 * CELL, beam.y2 * CELL);
        g.lineTo((beam.x2 + (beam.x1 - beam.x2) * 0.5) * CELL + 6, (beam.y2 + (beam.y1 - beam.y2) * 0.5) * CELL + 6);
        g.stroke();
      }
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(beam.x2 * CELL, beam.y2 * CELL, beam.kind === 'break' ? 7 : 4, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // pingouins
    for (const p of s.players) {
      const x = p.x * CELL;
      const y = p.y * CELL;
      g.save();
      if (isBoosted(p, s)) {
        g.shadowColor = PALETTE.cyan;
        g.shadowBlur = 18;
      }
      if (isInverted(p, s)) {
        g.strokeStyle = PALETTE.red;
        g.lineWidth = 2;
        g.globalAlpha = 0.6 + Math.sin(t * 14) * 0.4;
        g.beginPath();
        g.arc(x, y, 15, 0, Math.PI * 2);
        g.stroke();
        g.globalAlpha = 1;
      }
      if (t < p.hitUntil) g.globalAlpha = 0.5 + Math.sin(t * 40) * 0.3;
      const flip = p.facing === 'left' ? -1 : 1;
      g.translate(x, y);
      g.scale(flip, 1);
      if (spriteReady(sprites[p.id])) g.drawImage(sprites[p.id], -15, -19, 30, 36);
      else {
        g.fillStyle = p.id === 1 ? PALETTE.cyan : PALETTE.gold;
        g.beginPath();
        g.arc(0, 0, 11, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      // scanneur : petit repere dans la direction du regard
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing];
      g.fillStyle = PALETTE.cyan;
      g.beginPath();
      g.arc(x + d[0] * 15, y + d[1] * 15, 2.5, 0, Math.PI * 2);
      g.fill();
      if (s.mode === 'duo') {
        g.fillStyle = '#ffffff';
        g.font = '700 10px Inter, Arial, sans-serif';
        g.textAlign = 'center';
        g.fillText(`J${p.id}`, x, y - 20);
      }
    }

    if (isRevealed(s)) {
      g.strokeStyle = PALETTE.gold;
      g.lineWidth = 4;
      g.globalAlpha = 0.5 + Math.sin(t * 8) * 0.3;
      g.strokeRect(2, 2, W - 4, H - 4);
      g.globalAlpha = 1;
    }
  }, [drawStatic, sprites]);

  /* ---------- Boucle de jeu ---------- */
  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      if (!s) return;
      const inputs: Partial<Record<PlayerId, Vec>> = {};
      for (const id of [1, 2] as PlayerId[]) {
        const keys = held.current[id];
        const key = keys[keys.length - 1];
        const entry = key ? KEYMAP[s.mode][key] : undefined;
        inputs[id] = entry?.dir ?? { x: 0, y: 0 };
      }
      if (padDir.current) inputs[1] = padDir.current;
      try {
        handleEvents(update(s, inputs, dt));
        draw();
      } catch (err) {
        // une erreur sur une image ne doit jamais bloquer la partie : on la signale et la boucle continue
        console.error('[labyrinthe]', err);
      }

      hudTimer += dt;
      if (hudTimer > 0.1 || s.phase !== 'playing') {
        hudTimer = 0;
        const [p1, p2] = s.players;
        setHud({
          timeLeft: s.timeLeft,
          p1: p1.points,
          p2: p2?.points ?? 0,
          inv1: isInverted(p1, s),
          inv2: !!p2 && isInverted(p2, s),
          boost1: isBoosted(p1, s),
          boost2: !!p2 && isBoosted(p2, s),
          reveal: isRevealed(s),
          seq: Math.max(...s.players.map(sequenceProgress)),
        });
      }
      if (s.phase !== 'playing') {
        setResult({ winner: s.winner, scores: s.players.map((p) => finalScore(s, p)), timeout: s.phase === 'timeout' });
        setPhase('over');
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, gameId, draw, handleEvents]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const down = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (!s || (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA'].includes(e.target.tagName))) return;
      const k = e.key.toLowerCase();
      const entry = KEYMAP[s.mode][k];
      if (!entry) return;
      e.preventDefault();
      if (entry.shoot) {
        if (!e.repeat) handleEvents(shoot(s, entry.player));
        return;
      }
      const list = held.current[entry.player];
      if (!list.includes(k)) list.push(k);
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      for (const id of [1, 2] as PlayerId[]) held.current[id] = held.current[id].filter((x) => x !== k);
    };
    const blur = () => {
      held.current = { 1: [], 2: [] };
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [phase, handleEvents]);

  // premier rendu de la carte derriere l'ecran d'accueil
  useEffect(() => {
    if (!stateRef.current) stateRef.current = createLaserMaze('solo');
    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    draw();
  }, [draw]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 450);
    return () => clearTimeout(id);
  }, [flash]);

  const start = (m: Mode) => {
    mazeSounds.unlock();
    // remise a zero complete : nouvelle partie, entrees, effets et interface
    stateRef.current = createLaserMaze(m);
    staticLayer.current = null;
    ghostRef.current = m === 'solo' && showGhost && validGhost(ghost) ? ghost : null;
    held.current = { 1: [], 2: [] };
    padDir.current = null;
    setHud({ timeLeft: RULES.timeLimit, p1: 0, p2: 0, inv1: false, inv2: false, boost1: false, boost2: false, reveal: false, seq: 0 });
    setToast(null);
    setFlash(null);
    setMode(m);
    setResult(null);
    setSaved(null);
    setSaving(false);
    setGameId((n) => n + 1);
    setPhase('playing');
    hush();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    canvasRef.current?.focus({ preventScroll: true });
    canvasRef.current?.scrollIntoView({ block: 'nearest' });
    // acces de test en developpement uniquement
    if (import.meta.env.DEV) (window as unknown as { __laserMaze?: unknown }).__laserMaze = stateRef;
  };

  // fin de partie : le bouton Rejouer prend le focus et Entree / Espace / R relancent une partie,
  // pour pouvoir enchainer les parties sans souris (avant, le clavier ne faisait plus rien)
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (phase !== 'over') return;
    replayRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      const inGame = e.target === document.body || (e.target instanceof Node && !!sectionRef.current?.contains(e.target));
      const onButton = e.target instanceof HTMLButtonElement;
      if (inGame && (k === 'r' || (!onButton && (k === 'enter' || k === ' ')))) {
        e.preventDefault();
        startRef.current(mode);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, mode]);

  const winnerIndex = result?.winner ? result.winner - 1 : 0;
  const best = result?.scores[winnerIndex];

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const s = stateRef.current;
    if (!s || !best || saving || saved) return;
    const username = name.trim().slice(0, 24) || 'Anonyme';
    setSaving(true);
    try {
      const res = await submitLaserScore({
        username,
        points: best.points,
        timeLeft: best.timeLeft,
        score: best.score,
        mode,
        ghostPath: mode === 'solo' && !result?.timeout ? s.ghostPath : undefined,
      });
      setSaved(res);
      refreshBoard();
    } finally {
      setSaving(false);
    }
  };

  const onCanvasClick = () => {
    const s = stateRef.current;
    if (phase === 'playing' && s) handleEvents(shoot(s, 1));
  };

  const padPress = (dir: Vec) => () => {
    padDir.current = dir;
  };
  const padRelease = () => {
    padDir.current = null;
  };

  const timeLeft = Math.max(0, hud.timeLeft);
  const timerLabel = `${Math.floor(timeLeft / 60)}:${String(Math.floor(timeLeft % 60)).padStart(2, '0')}`;

  return (
    <section ref={sectionRef} className="lmaze" aria-label="Labyrinthe des Archives Oubliées">
      <div className="lmaze__stage">
        <header className="lmaze__hud" aria-live="off">
          <span className={`lmaze__chip ${timeLeft < 20 ? 'is-urgent' : ''}`}>
            <Icon name="clock" size={14} /> <span className="mono">{timerLabel}</span>
          </span>
          <span className="lmaze__chip">
            {mode === 'duo' ? 'J1 ' : ''}
            <strong className="mono">{hud.p1}</strong> pts
          </span>
          {mode === 'duo' && (
            <span className="lmaze__chip">
              J2 <strong className="mono">{hud.p2}</strong> pts
            </span>
          )}
          {(hud.boost1 || hud.boost2) && <span className="lmaze__chip is-cyan">Flux stable</span>}
          {(hud.inv1 || hud.inv2) && (
            <span className="lmaze__chip is-red">
              <Icon name="alert" size={14} /> Commandes inversées
            </span>
          )}
          {hud.reveal && <span className="lmaze__chip is-gold">Révélation</span>}
          <span className="lmaze__seq" title="Séquence secrète : Cyan, Rouge, Doré">
            {RULES.secretSequence.map((c, i) => (
              <i key={c} className={`is-${c} ${i < hud.seq ? 'is-done' : ''}`} />
            ))}
          </span>
        </header>

        <div className={`lmaze__board ${flash ? `flash-${flash}` : ''}`}>
          <canvas
            ref={canvasRef}
            className="lmaze__canvas"
            width={W}
            height={H}
            tabIndex={0}
            onClick={onCanvasClick}
            aria-label="Plateau du labyrinthe vu de dessus. Flèches ou ZQSD pour se déplacer, Espace ou clic pour tirer."
          />
          {toast && (
            <div key={toast.key} className={`lmaze__toast is-${toast.tone}`} role="status">
              {toast.text}
            </div>
          )}

          {phase === 'ready' && (
            <div className="lmaze__overlay">
              <span className="eyebrow">Chambre forte, étage 2</span>
              <h3>Le Labyrinthe des Archives Oubliées</h3>
              <p>
                Équipé de son scanneur laser, votre pingouin doit rejoindre le terminal central au plus vite : ramassez les fragments de mémoire,
                franchissez les sas temporels et évitez les drones de sécurité.
              </p>
              <div className="lmaze__start">
                <button className="btn btn--primary" onClick={() => start('solo')}>
                  <Icon name="play" size={16} /> Jouer en solo
                </button>
                <button className="btn btn--ghost" onClick={() => start('duo')}>
                  <Icon name="gamepad" size={16} /> Mode Duo
                </button>
              </div>
              <label className="lmaze__toggle">
                <input type="checkbox" checked={showGhost} onChange={(e) => setShowGhost(e.target.checked)} disabled={!ghost} />
                {ghost ? `Affronter le fantôme de ${ghost.username} (${ghost.score} pts)` : 'Pas encore de fantôme : établissez le premier record !'}
              </label>
              <p className="lmaze__controls">
                Solo : <kbd>flèches</kbd> ou <kbd>ZQSD</kbd>, tir <kbd>Espace</kbd> ou clic. Duo : J1 <kbd>flèches</kbd> + <kbd>Entrée</kbd>, J2{' '}
                <kbd>ZQSD</kbd> + <kbd>Espace</kbd>.
              </p>
            </div>
          )}

          {phase === 'over' && (
            <div className="lmaze__overlay">
              <span className="eyebrow">{!result || result.timeout ? 'Temps écoulé' : mode === 'duo' ? `Victoire du joueur ${result.winner}` : 'Terminal atteint'}</span>
              <h3>{!result || result.timeout ? 'Les archives se referment...' : 'Archives sauvées !'}</h3>
              {best && (
                <p className="lmaze__formula mono">
                  {best.points} pts + {best.timeLeft.toFixed(1)} s × 10 = <strong>{best.score}</strong>
                </p>
              )}
              {mode === 'duo' && result && (
                <p className="lmaze__duo">
                  J1 : {result.scores[0].score} pts · J2 : {result.scores[1]?.score ?? 0} pts. Seul le premier arrivé garde le bonus de temps.
                </p>
              )}
              {!best ? null : !saved ? (
                <form className="lmaze__form" onSubmit={save}>
                  <label className="sr-only" htmlFor="lmaze-name">
                    Pseudo
                  </label>
                  <input id="lmaze-name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Votre pseudo" />
                  <button className="btn btn--primary" type="submit" disabled={saving}>
                    {saving ? 'Envoi...' : 'Enregistrer'}
                  </button>
                </form>
              ) : (
                <p className="lmaze__rank">
                  Classé <strong>#{saved.rank}</strong> {saved.source === 'local' ? '(classement local, serveur injoignable)' : 'au classement des Conservateurs'}
                </p>
              )}
              <div className="lmaze__start">
                <button ref={replayRef} className="btn btn--primary" onClick={() => start(mode)}>
                  <Icon name="refresh" size={16} /> Rejouer <kbd>R</kbd>
                </button>
                <button className="btn btn--ghost" onClick={() => setPhase('ready')}>
                  Changer de mode
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lmaze__pad" aria-label="Commandes tactiles du joueur 1">
          <button aria-label="Haut" className="lmaze__pad-up" onPointerDown={padPress({ x: 0, y: -1 })} onPointerUp={padRelease} onPointerLeave={padRelease}>
            <Icon name="arrow-up" size={18} />
          </button>
          <button aria-label="Gauche" className="lmaze__pad-left" onPointerDown={padPress({ x: -1, y: 0 })} onPointerUp={padRelease} onPointerLeave={padRelease}>
            <Icon name="arrow-left" size={18} />
          </button>
          <button aria-label="Tirer" className="lmaze__pad-fire" onPointerDown={onCanvasClick}>
            <Icon name="spark" size={18} />
          </button>
          <button aria-label="Droite" className="lmaze__pad-right" onPointerDown={padPress({ x: 1, y: 0 })} onPointerUp={padRelease} onPointerLeave={padRelease}>
            <Icon name="arrow-right" size={18} />
          </button>
          <button aria-label="Bas" className="lmaze__pad-down" onPointerDown={padPress({ x: 0, y: 1 })} onPointerUp={padRelease} onPointerLeave={padRelease}>
            <Icon name="arrow-down" size={18} />
          </button>
        </div>
      </div>

      <aside className="lmaze__side">
        <section className="lmaze__panel panel" aria-labelledby="lmaze-top">
          <header>
            <h3 id="lmaze-top">
              <Icon name="trophy" size={18} /> Top 10 des Conservateurs
            </h3>
            {board?.source === 'local' && <span className="chip">Local</span>}
          </header>
          {!board ? (
            <p className="lmaze__muted">Chargement...</p>
          ) : board.scores.length === 0 ? (
            <EmptyState art="leaderboard" title="Aucun record" text="Soyez le premier conservateur à sauver les archives." />
          ) : (
            <ol className="lmaze__scores">
              {board.scores.map((s, i) => (
                <li key={s.id} className={i < 3 ? `is-top-${i + 1}` : ''}>
                  <span className="lmaze__rank-n mono">{i + 1}</span>
                  <span className="lmaze__name">
                    {s.username}
                    {s.mode === 'duo' && <em> duo</em>}
                  </span>
                  <span className="mono">{s.score}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="lmaze__panel lmaze__rules panel" aria-labelledby="lmaze-rules">
          <h3 id="lmaze-rules">Comment jouer</h3>
          <ol className="lmaze__steps">
            <li>
              <strong>Objectif :</strong> amenez votre pingouin jusqu'au <span className="lmaze__tag is-cyan">terminal central</span> (le cercle
              cyan) avant la fin des <strong>2 minutes</strong>.
            </li>
            <li>
              <strong>Bouger :</strong> <kbd>flèches</kbd> ou <kbd>ZQSD</kbd>. <strong>Tirer :</strong> <kbd>Espace</kbd> ou un clic, le laser part
              dans la direction du regard.
            </li>
            <li>
              <strong>Score final</strong> = vos points + chaque seconde restante × 10. Arriver vite rapporte plus que tout ramasser.
            </li>
          </ol>

          <h3>Ce qui rapporte</h3>
          <ul className="lmaze__legend">
            <li>
              <i className="is-fragment" /> Fragment de mémoire doré : <b>+100</b>
            </li>
            <li>
              <i className="is-cyan" /> Sas cyan : <b>+150</b> et vitesse augmentée 3 s
            </li>
            <li>
              <i className="is-cracked" /> Grille fissurée : 2 tirs pour ouvrir un raccourci, <b>+20</b>
            </li>
            <li>
              <i className="is-bot" /> Drone touché par votre laser : immobilisé 2 s, <b>+30</b>
            </li>
          </ul>

          <h3>Ce qui piège</h3>
          <ul className="lmaze__legend">
            <li>
              <i className="is-red" /> Sas rouge : haut et bas, gauche et droite inversés pendant 5 s
            </li>
            <li>
              <i className="is-violet" /> Sas violet : téléportation vers un autre sas violet
            </li>
            <li>
              <i className="is-scrambled" /> Sas gris « ? » : effet caché jusqu'au passage
            </li>
            <li>
              <i className="is-bot" /> Tir de drone (point rouge) : <b>-50</b>
            </li>
            <li>
              <i className="is-armored" /> Marbre à bordure dorée : renvoie le laser, <b>-3 s</b>
            </li>
          </ul>

          <p className="lmaze__tip">
            <strong>Astuce :</strong> passez un sas <span className="lmaze__tag is-cyan">cyan</span>, puis un{' '}
            <span className="lmaze__tag is-red">rouge</span>, puis un <span className="lmaze__tag is-gold">doré</span> : tous les sas deviennent
            cyan pendant 10 s et vous gagnez <b>+500</b>. Les couleurs changent toutes les 4 s, la barre en haut à droite suit votre séquence.
          </p>
        </section>
      </aside>
    </section>
  );
}
