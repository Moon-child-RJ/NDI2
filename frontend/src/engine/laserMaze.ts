/* =====================================================================
   Le Labyrinthe des Archives Oubliees (defi LaserGame Evolution).
   Moteur du jeu, sans rendu ni DOM : generation de la carte, sas
   temporels, murs destructibles, drones patrouilleurs, fragments,
   chronometre, score et trajet du replay fantome.

   Unites : une case = 1. Les positions sont celles du centre des
   personnages (une case (x, y) a son centre en (x + 0.5, y + 0.5)).
   ===================================================================== */

export type Tile = 'floor' | 'wall' | 'armored' | 'cracked' | 'border';
export type SasColor = 'cyan' | 'red' | 'violet' | 'gold';
export type Dir = 'up' | 'down' | 'left' | 'right';
export type PlayerId = 1 | 2;
export type Mode = 'solo' | 'duo';

export interface Vec {
  x: number;
  y: number;
}

export interface Sas {
  id: number;
  x: number;
  y: number;
  /** Couloir horizontal (le sas est une barre verticale) ou vertical */
  horizontal: boolean;
  color: SasColor;
  /** Sas brouille : affiche en gris, son effet reel reste cache */
  scrambled: boolean;
}

export interface Player {
  id: PlayerId;
  x: number;
  y: number;
  facing: Dir;
  points: number;
  boostUntil: number;
  invertUntil: number;
  hitUntil: number;
  /** Sas sur lequel le joueur se trouve (evite de le declencher en boucle) */
  onSas: number | null;
  /** Dernieres couleurs franchies, pour la sequence secrete */
  sequence: SasColor[];
  cooldown: number;
}

export interface Bot {
  id: number;
  x: number;
  y: number;
  axis: 'x' | 'y';
  min: number;
  max: number;
  dir: 1 | -1;
  fireIn: number;
  stunnedUntil: number;
}

export interface Bolt {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export interface Beam {
  owner: PlayerId;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'hit' | 'break' | 'armored' | 'absorb' | 'bot';
  until: number;
}

export interface Fragment {
  x: number;
  y: number;
  taken: boolean;
}

export type Phase = 'playing' | 'won' | 'timeout';

export interface LaserMazeState {
  mode: Mode;
  cols: number;
  rows: number;
  tiles: Tile[][];
  crackHp: number[][];
  /** Incremente a chaque mur detruit : le rendu redessine le decor statique */
  tilesVersion: number;
  sas: Sas[];
  fragments: Fragment[];
  bots: Bot[];
  bolts: Bolt[];
  beams: Beam[];
  players: Player[];
  terminal: Vec;
  time: number;
  timeLeft: number;
  nextCycle: number;
  revealUntil: number;
  phase: Phase;
  winner: PlayerId | null;
  ghostPath: [number, number][];
  ghostTimer: number;
}

export type MazeEvent =
  | { type: 'shoot'; player: PlayerId }
  | { type: 'wall-hit'; player: PlayerId }
  | { type: 'wall-break'; player: PlayerId }
  | { type: 'armored'; player: PlayerId }
  | { type: 'bot-stun'; player: PlayerId }
  | { type: 'sas'; player: PlayerId; color: SasColor; wasScrambled: boolean }
  | { type: 'teleport'; player: PlayerId }
  | { type: 'reveal'; player: PlayerId }
  | { type: 'fragment'; player: PlayerId }
  | { type: 'hit'; player: PlayerId }
  | { type: 'bot-fire' }
  | { type: 'cycle' }
  | { type: 'win'; player: PlayerId }
  | { type: 'timeout' };

export const RULES = {
  cols: 20,
  rows: 15,
  /** Graine fixe : tout le monde joue la meme carte, le fantome reste pertinent */
  seed: 2046,
  timeLimit: 120,
  cycleSeconds: 4,
  speed: 3.6,
  boostFactor: 1.6,
  boostSeconds: 3,
  invertSeconds: 5,
  revealSeconds: 10,
  cyanPoints: 150,
  goldPoints: 50,
  revealPoints: 500,
  fragmentPoints: 100,
  wallPoints: 20,
  botStunPoints: 30,
  hitPenalty: 50,
  armoredPenalty: 3,
  crackedHp: 2,
  shootCooldown: 0.3,
  botSpeed: 1.6,
  botFireEvery: 2,
  boltSpeed: 3.2,
  ghostSampleSeconds: 0.1,
  maxGhostPoints: 1500,
  secretSequence: ['cyan', 'red', 'gold'] as SasColor[],
};

const RADIUS = 0.3;

/* ------------------------------------------------------------------ */
/*  Hasard                                                             */
/* ------------------------------------------------------------------ */

/** Generateur reproductible (mulberry32) pour la carte. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickColor(rand: () => number = Math.random): SasColor {
  const r = rand();
  if (r < 0.35) return 'cyan';
  if (r < 0.6) return 'red';
  if (r < 0.85) return 'violet';
  return 'gold';
}

/* ------------------------------------------------------------------ */
/*  Generation de la carte                                             */
/* ------------------------------------------------------------------ */

const NEIGHBORS: [number, number][] = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

function bfs(tiles: Tile[][], from: Vec): number[][] {
  const rows = tiles.length;
  const cols = tiles[0].length;
  const dist = Array.from({ length: rows }, () => Array<number>(cols).fill(Infinity));
  const queue: Vec[] = [from];
  dist[from.y][from.x] = 0;
  while (queue.length) {
    const c = queue.shift()!;
    for (const [dx, dy] of NEIGHBORS) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      if (tiles[ny]?.[nx] !== 'floor' || dist[ny][nx] !== Infinity) continue;
      dist[ny][nx] = dist[c.y][c.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export const START: Record<PlayerId, Vec> = { 1: { x: 1, y: 1 }, 2: { x: 17, y: 13 } };

export function createLaserMaze(mode: Mode = 'solo'): LaserMazeState {
  const { cols, rows } = RULES;
  const rand = seededRandom(RULES.seed);
  const tiles: Tile[][] = Array.from({ length: rows }, () => Array<Tile>(cols).fill('wall'));
  const lastCellX = 17;
  const lastCellY = 13;

  /* 1. Labyrinthe parfait (exploration en profondeur) sur les cases impaires */
  const stack: Vec[] = [{ x: 1, y: 1 }];
  tiles[1][1] = 'floor';
  while (stack.length) {
    const c = stack[stack.length - 1];
    const options = NEIGHBORS.map(([dx, dy]) => ({ x: c.x + dx * 2, y: c.y + dy * 2, dx, dy })).filter(
      (n) => n.x >= 1 && n.y >= 1 && n.x <= lastCellX && n.y <= lastCellY && tiles[n.y][n.x] === 'wall',
    );
    if (!options.length) {
      stack.pop();
      continue;
    }
    const n = options[Math.floor(rand() * options.length)];
    tiles[c.y + n.dy][c.x + n.dx] = 'floor';
    tiles[n.y][n.x] = 'floor';
    stack.push({ x: n.x, y: n.y });
  }

  /* 2. Salle du terminal central */
  const terminal = { x: 9, y: 7 };
  for (let y = 6; y <= 8; y++) for (let x = 8; x <= 10; x++) tiles[y][x] = 'floor';

  /* 3. Quelques boucles pour multiplier les chemins */
  const isSeparator = (x: number, y: number) =>
    tiles[y][x] === 'wall' &&
    x > 0 &&
    y > 0 &&
    x < lastCellX + 1 &&
    y < lastCellY + 1 &&
    ((tiles[y][x - 1] === 'floor' && tiles[y][x + 1] === 'floor') || (tiles[y - 1][x] === 'floor' && tiles[y + 1][x] === 'floor'));
  const separators: Vec[] = [];
  for (let y = 1; y <= lastCellY; y++) for (let x = 1; x <= lastCellX; x++) if (isSeparator(x, y)) separators.push({ x, y });
  separators.sort(() => rand() - 0.5);
  separators.slice(0, 6).forEach((s) => (tiles[s.y][s.x] = 'floor'));

  /* 4. Murs fissures : ceux qui raccourcissent le plus le trajet vers le terminal */
  const dist = bfs(tiles, terminal);
  const crackCandidates = separators
    .slice(6)
    .filter((s) => isSeparator(s.x, s.y))
    .map((s) => {
      const horizontal = tiles[s.y][s.x - 1] === 'floor' && tiles[s.y][s.x + 1] === 'floor';
      const a = horizontal ? dist[s.y][s.x - 1] : dist[s.y - 1][s.x];
      const b = horizontal ? dist[s.y][s.x + 1] : dist[s.y + 1][s.x];
      return { ...s, gain: Math.abs(a - b) + rand() * 3 };
    })
    .sort((p, q) => q.gain - p.gain);
  const crackHp = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  const cracked: Vec[] = [];
  for (const c of crackCandidates) {
    if (cracked.length >= 7) break;
    if (cracked.some((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < 4)) continue;
    cracked.push(c);
    tiles[c.y][c.x] = 'cracked';
    crackHp[c.y][c.x] = RULES.crackedHp;
  }

  /* 5. Bordure et murs blindes en marbre renforce */
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (x === 0 || y === 0 || x >= cols - 2 || y === rows - 1) {
        if (tiles[y][x] === 'wall') tiles[y][x] = 'border';
      } else if (tiles[y][x] === 'wall' && rand() < 0.2) {
        tiles[y][x] = 'armored';
      }
    }
  }

  /* 6. Sas temporels dans les couloirs */
  const nearStart = (x: number, y: number) =>
    Math.abs(x - START[1].x) + Math.abs(y - START[1].y) < 4 || Math.abs(x - START[2].x) + Math.abs(y - START[2].y) < 4;
  const inCenter = (x: number, y: number) => x >= 7 && x <= 11 && y >= 5 && y <= 9;
  const solid = (x: number, y: number) => tiles[y]?.[x] !== 'floor';
  const corridors: (Vec & { horizontal: boolean })[] = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (tiles[y][x] !== 'floor' || nearStart(x, y) || inCenter(x, y)) continue;
      const horizontal = solid(x, y - 1) && solid(x, y + 1) && !solid(x - 1, y) && !solid(x + 1, y);
      const vertical = solid(x - 1, y) && solid(x + 1, y) && !solid(x, y - 1) && !solid(x, y + 1);
      if (horizontal || vertical) corridors.push({ x, y, horizontal });
    }
  }
  corridors.sort(() => rand() - 0.5);
  const sas: Sas[] = [];
  for (const c of corridors) {
    if (sas.length >= 12) break;
    if (sas.some((s) => Math.abs(s.x - c.x) + Math.abs(s.y - c.y) < 4)) continue;
    sas.push({ id: sas.length, x: c.x, y: c.y, horizontal: c.horizontal, color: pickColor(rand), scrambled: rand() < 0.3 });
  }
  // au moins deux sas violets pour que la teleportation ait une destination
  sas.slice(0, 2).forEach((s) => (s.color = 'violet'));

  /* 7. Fragments de memoire dans les culs-de-sac */
  const fragments: Fragment[] = [];
  for (let y = 1; y < rows - 1 && fragments.length < 8; y++) {
    for (let x = 1; x < cols - 1 && fragments.length < 8; x++) {
      if (tiles[y][x] !== 'floor' || nearStart(x, y) || inCenter(x, y) || sas.some((s) => s.x === x && s.y === y)) continue;
      const walls = NEIGHBORS.filter(([dx, dy]) => solid(x + dx, y + dy)).length;
      if (walls === 3 && rand() < 0.75) fragments.push({ x: x + 0.5, y: y + 0.5, taken: false });
    }
  }

  // complete avec des cases libres eloignees si les culs-de-sac manquent
  const freeTiles: Vec[] = [];
  for (let y = 1; y < rows - 1; y++)
    for (let x = 1; x < cols - 1; x++)
      if (tiles[y][x] === 'floor' && !nearStart(x, y) && !inCenter(x, y) && !sas.some((o) => o.x === x && o.y === y)) freeTiles.push({ x, y });
  freeTiles.sort(() => rand() - 0.5);
  for (const t of freeTiles) {
    if (fragments.length >= 7) break;
    if (fragments.some((f) => Math.abs(f.x - 0.5 - t.x) + Math.abs(f.y - 0.5 - t.y) < 4)) continue;
    fragments.push({ x: t.x + 0.5, y: t.y + 0.5, taken: false });
  }

  /* 8. Drones patrouilleurs sur les deux plus longs couloirs droits */
  const runs: { axis: 'x' | 'y'; fixed: number; from: number; to: number }[] = [];
  for (let y = 1; y < rows - 1; y++) {
    let start = -1;
    for (let x = 1; x < cols; x++) {
      const open = tiles[y][x] === 'floor';
      if (open && start < 0) start = x;
      if ((!open || x === cols - 1) && start >= 0) {
        const end = open ? x : x - 1;
        if (end - start >= 3) runs.push({ axis: 'x', fixed: y, from: start, to: end });
        start = -1;
      }
    }
  }
  for (let x = 1; x < cols - 1; x++) {
    let start = -1;
    for (let y = 1; y < rows; y++) {
      const open = tiles[y][x] === 'floor';
      if (open && start < 0) start = y;
      if ((!open || y === rows - 1) && start >= 0) {
        const end = open ? y : y - 1;
        if (end - start >= 3) runs.push({ axis: 'y', fixed: x, from: start, to: end });
        start = -1;
      }
    }
  }
  const usable = runs
    .filter((r) => {
      for (let i = r.from; i <= r.to; i++) {
        const x = r.axis === 'x' ? i : r.fixed;
        const y = r.axis === 'x' ? r.fixed : i;
        if (nearStart(x, y) || inCenter(x, y)) return false;
      }
      return true;
    })
    .sort((a, b) => b.to - b.from - (a.to - a.from));
  const bots: Bot[] = [];
  for (const r of usable) {
    if (bots.length >= 2) break;
    const mid = (r.from + r.to) / 2 + 0.5;
    const pos = r.axis === 'x' ? { x: mid, y: r.fixed + 0.5 } : { x: r.fixed + 0.5, y: mid };
    if (bots.some((b) => Math.abs(b.x - pos.x) + Math.abs(b.y - pos.y) < 6)) continue;
    bots.push({
      id: bots.length,
      ...pos,
      axis: r.axis,
      min: r.from + 0.5,
      max: r.to + 0.5,
      dir: bots.length === 0 ? 1 : -1,
      fireIn: 1 + bots.length,
      stunnedUntil: 0,
    });
  }

  const makePlayer = (id: PlayerId): Player => ({
    id,
    x: START[id].x + 0.5,
    y: START[id].y + 0.5,
    facing: id === 1 ? 'right' : 'left',
    points: 0,
    boostUntil: 0,
    invertUntil: 0,
    hitUntil: 0,
    onSas: null,
    sequence: [],
    cooldown: 0,
  });

  return {
    mode,
    cols,
    rows,
    tiles,
    crackHp,
    tilesVersion: 0,
    sas,
    fragments,
    bots,
    bolts: [],
    beams: [],
    players: mode === 'duo' ? [makePlayer(1), makePlayer(2)] : [makePlayer(1)],
    terminal: { x: terminal.x + 0.5, y: terminal.y + 0.5 },
    time: 0,
    timeLeft: RULES.timeLimit,
    nextCycle: RULES.cycleSeconds,
    revealUntil: 0,
    phase: 'playing',
    winner: null,
    ghostPath: [[START[1].x + 0.5, START[1].y + 0.5]],
    ghostTimer: 0,
  };
}

/* ------------------------------------------------------------------ */
/*  Requetes                                                           */
/* ------------------------------------------------------------------ */

export const isSolid = (s: LaserMazeState, x: number, y: number): boolean => {
  const t = s.tiles[Math.floor(y)]?.[Math.floor(x)];
  return t === undefined || t !== 'floor';
};

const blockedAt = (s: LaserMazeState, x: number, y: number) =>
  isSolid(s, x - RADIUS, y - RADIUS) ||
  isSolid(s, x + RADIUS, y - RADIUS) ||
  isSolid(s, x - RADIUS, y + RADIUS) ||
  isSolid(s, x + RADIUS, y + RADIUS);

export const isRevealed = (s: LaserMazeState) => s.time < s.revealUntil;
export const isInverted = (p: Player, s: LaserMazeState) => s.time < p.invertUntil;
export const isBoosted = (p: Player, s: LaserMazeState) => s.time < p.boostUntil;

/** Couleur affichee d'un sas (grise si brouille, cyan pendant la revelation). */
export function displayedColor(s: LaserMazeState, sas: Sas): SasColor | 'scrambled' {
  if (isRevealed(s)) return 'cyan';
  return sas.scrambled ? 'scrambled' : sas.color;
}

/** Progression de la sequence secrete (0 a 3) d'un joueur. */
export function sequenceProgress(p: Player): number {
  const seq = RULES.secretSequence;
  for (let n = Math.min(seq.length - 1, p.sequence.length); n > 0; n--) {
    const tail = p.sequence.slice(-n);
    if (tail.every((c, i) => c === seq[i])) return n;
  }
  return 0;
}

/** Score final : Points collectes + (Temps restant x 10). Seul le vainqueur garde son bonus de temps. */
export function finalScore(s: LaserMazeState, p: Player): { points: number; timeLeft: number; score: number } {
  const timeLeft = s.phase === 'won' && s.winner === p.id ? Math.max(0, Math.round(s.timeLeft * 10) / 10) : 0;
  return { points: p.points, timeLeft, score: p.points + Math.floor(timeLeft * 10) };
}

/* ------------------------------------------------------------------ */
/*  Simulation                                                         */
/* ------------------------------------------------------------------ */

const DIR_VEC: Record<Dir, Vec> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

function reroll(sas: Sas) {
  sas.color = pickColor();
  sas.scrambled = Math.random() < 0.3;
}

function movePlayer(s: LaserMazeState, p: Player, input: Vec, dt: number) {
  let { x: ix, y: iy } = input;
  if (isInverted(p, s)) {
    ix = -ix;
    iy = -iy;
  }
  if (ix === 0 && iy === 0) return;
  // un seul axe a la fois dans un labyrinthe : le plus recent l'emporte deja cote clavier
  if (ix !== 0 && iy !== 0) iy = 0;
  p.facing = ix > 0 ? 'right' : ix < 0 ? 'left' : iy > 0 ? 'down' : 'up';
  const speed = RULES.speed * (isBoosted(p, s) ? RULES.boostFactor : 1) * dt;

  if (ix !== 0) {
    // aide aux virages : recentre doucement sur la ligne
    const cy = Math.floor(p.y) + 0.5;
    p.y += Math.sign(cy - p.y) * Math.min(Math.abs(cy - p.y), speed);
    const nx = p.x + ix * speed;
    if (!blockedAt(s, nx, p.y)) p.x = nx;
  } else {
    const cx = Math.floor(p.x) + 0.5;
    p.x += Math.sign(cx - p.x) * Math.min(Math.abs(cx - p.x), speed);
    const ny = p.y + iy * speed;
    if (!blockedAt(s, p.x, ny)) p.y = ny;
  }
}

function crossSas(s: LaserMazeState, p: Player, sas: Sas, events: MazeEvent[]) {
  const wasScrambled = sas.scrambled;
  const color: SasColor = isRevealed(s) ? 'cyan' : sas.color;
  events.push({ type: 'sas', player: p.id, color, wasScrambled });
  p.sequence = [...p.sequence, sas.color].slice(-RULES.secretSequence.length);

  switch (color) {
    case 'cyan':
      p.points += RULES.cyanPoints;
      p.boostUntil = s.time + RULES.boostSeconds;
      break;
    case 'red':
      p.invertUntil = s.time + RULES.invertSeconds;
      break;
    case 'violet': {
      const others = s.sas.filter((o) => o.id !== sas.id && o.color === 'violet');
      const pool = others.length ? others : s.sas.filter((o) => o.id !== sas.id);
      const dest = pool[Math.floor(Math.random() * pool.length)];
      if (dest) {
        p.x = dest.x + 0.5;
        p.y = dest.y + 0.5;
        p.onSas = dest.id;
        events.push({ type: 'teleport', player: p.id });
      }
      break;
    }
    case 'gold':
      p.points += RULES.goldPoints;
      break;
  }

  const seq = RULES.secretSequence;
  if (p.sequence.length === seq.length && p.sequence.every((c, i) => c === seq[i])) {
    s.revealUntil = s.time + RULES.revealSeconds;
    p.points += RULES.revealPoints;
    p.sequence = [];
    events.push({ type: 'reveal', player: p.id });
  }
  // un sas franchi change d'etat
  reroll(sas);
}

function updateBots(s: LaserMazeState, dt: number, events: MazeEvent[]) {
  for (const b of s.bots) {
    if (s.time < b.stunnedUntil) continue;
    const key = b.axis;
    b[key] += b.dir * RULES.botSpeed * dt;
    if (b[key] >= b.max) {
      b[key] = b.max;
      b.dir = -1;
    } else if (b[key] <= b.min) {
      b[key] = b.min;
      b.dir = 1;
    }

    b.fireIn -= dt;
    if (b.fireIn <= 0) {
      b.fireIn = RULES.botFireEvery;
      // vise un joueur aligne et visible, sinon tire droit devant
      let aim: Vec = b.axis === 'x' ? { x: b.dir, y: 0 } : { x: 0, y: b.dir };
      for (const p of s.players) {
        const sameRow = Math.floor(p.y) === Math.floor(b.y);
        const sameCol = Math.floor(p.x) === Math.floor(b.x);
        if (!sameRow && !sameCol) continue;
        const d: Vec = sameRow ? { x: Math.sign(p.x - b.x), y: 0 } : { x: 0, y: Math.sign(p.y - b.y) };
        let cx = b.x;
        let cy = b.y;
        let clear = true;
        for (let i = 0; i < 20; i++) {
          cx += d.x * 0.5;
          cy += d.y * 0.5;
          if (Math.hypot(cx - p.x, cy - p.y) < 0.5) break;
          if (isSolid(s, cx, cy)) {
            clear = false;
            break;
          }
        }
        if (clear) {
          aim = d;
          break;
        }
      }
      s.bolts.push({ x: b.x, y: b.y, dx: aim.x, dy: aim.y });
      events.push({ type: 'bot-fire' });
    }
  }

  s.bolts = s.bolts.filter((bolt) => {
    bolt.x += bolt.dx * RULES.boltSpeed * dt;
    bolt.y += bolt.dy * RULES.boltSpeed * dt;
    if (isSolid(s, bolt.x, bolt.y)) return false;
    for (const p of s.players) {
      if (Math.hypot(p.x - bolt.x, p.y - bolt.y) < 0.42) {
        if (s.time >= p.hitUntil) {
          p.points = Math.max(0, p.points - RULES.hitPenalty);
          p.hitUntil = s.time + 1;
          events.push({ type: 'hit', player: p.id });
        }
        return false;
      }
    }
    return true;
  });
}

/** Avance la partie de dt secondes. inputs : direction voulue par joueur (-1, 0 ou 1 par axe). */
export function update(s: LaserMazeState, inputs: Partial<Record<PlayerId, Vec>>, dt: number): MazeEvent[] {
  const events: MazeEvent[] = [];
  if (s.phase !== 'playing') return events;
  s.time += dt;
  s.timeLeft -= dt;
  s.beams = s.beams.filter((b) => b.until > s.time);

  if (s.time >= s.nextCycle) {
    s.nextCycle += RULES.cycleSeconds;
    s.sas.forEach((sas) => {
      if (!s.players.some((p) => p.onSas === sas.id)) reroll(sas);
    });
    events.push({ type: 'cycle' });
  }

  for (const p of s.players) {
    p.cooldown = Math.max(0, p.cooldown - dt);
    movePlayer(s, p, inputs[p.id] ?? { x: 0, y: 0 }, dt);

    const tx = Math.floor(p.x);
    const ty = Math.floor(p.y);
    const sas = s.sas.find((o) => o.x === tx && o.y === ty);
    if (!sas) p.onSas = null;
    else if (p.onSas !== sas.id) {
      p.onSas = sas.id;
      crossSas(s, p, sas, events);
    }

    for (const f of s.fragments) {
      if (!f.taken && Math.hypot(f.x - p.x, f.y - p.y) < 0.45) {
        f.taken = true;
        p.points += RULES.fragmentPoints;
        events.push({ type: 'fragment', player: p.id });
      }
    }

    if (Math.hypot(s.terminal.x - p.x, s.terminal.y - p.y) < 0.6) {
      s.phase = 'won';
      s.winner = p.id;
      events.push({ type: 'win', player: p.id });
      break;
    }
  }

  updateBots(s, dt, events);

  // echantillonnage du trajet du joueur 1 pour le replay fantome
  s.ghostTimer += dt;
  if (s.ghostTimer >= RULES.ghostSampleSeconds && s.ghostPath.length < RULES.maxGhostPoints) {
    s.ghostTimer -= RULES.ghostSampleSeconds;
    const p1 = s.players[0];
    s.ghostPath.push([Math.round(p1.x * 100) / 100, Math.round(p1.y * 100) / 100]);
  }

  if (s.phase === 'playing' && s.timeLeft <= 0) {
    s.timeLeft = 0;
    s.phase = 'timeout';
    events.push({ type: 'timeout' });
  }
  return events;
}

/** Tir du scanneur laser dans la direction du regard. */
export function shoot(s: LaserMazeState, id: PlayerId): MazeEvent[] {
  const p = s.players.find((pl) => pl.id === id);
  if (!p || s.phase !== 'playing' || p.cooldown > 0) return [];
  p.cooldown = RULES.shootCooldown;
  const events: MazeEvent[] = [{ type: 'shoot', player: id }];
  const d = DIR_VEC[p.facing];
  let x = p.x;
  let y = p.y;
  const beam = (kind: Beam['kind']) =>
    s.beams.push({ owner: id, x1: p.x, y1: p.y, x2: x, y2: y, kind, until: s.time + (kind === 'armored' ? 0.35 : 0.14) });

  for (let i = 0; i < 80; i++) {
    x += d.x * 0.25;
    y += d.y * 0.25;
    const bot = s.bots.find((b) => Math.hypot(b.x - x, b.y - y) < 0.4);
    if (bot) {
      bot.stunnedUntil = s.time + 2.5;
      p.points += RULES.botStunPoints;
      beam('bot');
      events.push({ type: 'bot-stun', player: id });
      return events;
    }
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const tile = s.tiles[ty]?.[tx];
    if (tile === undefined || tile === 'floor') continue;

    if (tile === 'cracked') {
      s.crackHp[ty][tx] -= 1;
      if (s.crackHp[ty][tx] <= 0) {
        s.tiles[ty][tx] = 'floor';
        s.tilesVersion += 1;
        p.points += RULES.wallPoints;
        beam('break');
        events.push({ type: 'wall-break', player: id });
      } else {
        beam('hit');
        events.push({ type: 'wall-hit', player: id });
      }
    } else if (tile === 'armored') {
      // le marbre renforce renvoie le rayon : surcharge, -3 s
      s.timeLeft = Math.max(0, s.timeLeft - RULES.armoredPenalty);
      beam('armored');
      events.push({ type: 'armored', player: id });
    } else {
      beam('absorb');
    }
    return events;
  }
  beam('absorb');
  return events;
}
