/* =====================================================================
   Logique du Dedale des Archives Perdues (defi LaserGame Evolution).
   Generation du labyrinthe, portes a effets, murs destructibles, score.
   Aucune dependance au rendu : le composant canvas ne fait que dessiner.
   ===================================================================== */

export type Tile = 'floor' | 'wall' | 'cracked';
export type DoorColor = 'blue' | 'red' | 'violet' | 'mystery';
export type Dir = 'up' | 'down' | 'left' | 'right';

export interface MazeDoor {
  id: number;
  x: number;
  y: number;
  color: DoorColor;
  /** Les portes cycliques changent de couleur toutes les 4 secondes */
  cycling: boolean;
  used: boolean;
}

export interface MazeState {
  cols: number;
  rows: number;
  tiles: Tile[][];
  doors: MazeDoor[];
  exit: { x: number; y: number };
  drone: { x: number; y: number; px: number; py: number; facing: Dir };
  elapsed: number;
  points: number;
  doorsCrossed: number;
  invertedUntil: number;
  blueStreak: number;
  comboUntil: number;
  wallsDestroyed: number;
  penalties: number;
  finished: boolean;
  failed: boolean;
}

export type MazeEvent =
  | { type: 'door'; color: DoorColor; effect: 'bonus' | 'invert' | 'teleport'; door: MazeDoor }
  | { type: 'combo' }
  | { type: 'wall-destroyed'; x: number; y: number }
  | { type: 'wall-armored'; x: number; y: number }
  | { type: 'exit' }
  | { type: 'timeout' };

export const MAZE_RULES = {
  cols: 25,
  rows: 17,
  timeLimit: 150,
  cycleSeconds: 4,
  invertSeconds: 5,
  blueTimeBonus: 5,
  bluePoints: 150,
  doorPoints: 120,
  wallPoints: 20,
  armoredPenalty: 3,
  comboPoints: 300,
  comboSeconds: 8,
  baseScore: 2000,
  timePenaltyPerSecond: 8,
  droneSpeed: 9,
};

const CYCLE: DoorColor[] = ['blue', 'red', 'violet'];

/** Generateur pseudo-aleatoire reproductible (mulberry32). */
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

export function createMaze(seed = Date.now()): MazeState {
  const { cols, rows } = MAZE_RULES;
  const rand = seededRandom(seed);
  const tiles: Tile[][] = Array.from({ length: rows }, () => Array<Tile>(cols).fill('wall'));

  /* Labyrinthe parfait par exploration en profondeur */
  const stack: [number, number][] = [[1, 1]];
  tiles[1][1] = 'floor';
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = (
      [
        [0, -2],
        [0, 2],
        [-2, 0],
        [2, 0],
      ] as const
    )
      .map(([dx, dy]) => [cx + dx, cy + dy, dx, dy] as const)
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && tiles[ny][nx] === 'wall');
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const [nx, ny, dx, dy] = options[Math.floor(rand() * options.length)];
    tiles[cy + dy / 2][cx + dx / 2] = 'floor';
    tiles[ny][nx] = 'floor';
    stack.push([nx, ny]);
  }

  /* Murs fissures : murs interieurs separant deux couloirs (raccourcis) */
  const candidates: [number, number][] = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (tiles[y][x] !== 'wall') continue;
      const horizontal = tiles[y][x - 1] === 'floor' && tiles[y][x + 1] === 'floor';
      const vertical = tiles[y - 1][x] === 'floor' && tiles[y + 1][x] === 'floor';
      if (horizontal !== vertical) candidates.push([x, y]);
    }
  }
  candidates.sort(() => rand() - 0.5);
  candidates.slice(0, 30).forEach(([x, y]) => (tiles[y][x] = 'cracked'));

  /* Portes a effets sur des cases de couloir */
  const exit = { x: cols - 2, y: rows - 2 };
  const floorCells: [number, number][] = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const nearStart = x < 4 && y < 4;
      const isExit = x === exit.x && y === exit.y;
      if (tiles[y][x] === 'floor' && !nearStart && !isExit) floorCells.push([x, y]);
    }
  }
  floorCells.sort(() => rand() - 0.5);
  const palette: DoorColor[] = ['blue', 'blue', 'blue', 'blue', 'red', 'red', 'red', 'violet', 'violet', 'violet', 'mystery', 'mystery', 'mystery'];
  const doors: MazeDoor[] = [];
  for (const [x, y] of floorCells) {
    if (doors.length >= 18) break;
    if (doors.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 4)) continue;
    const i = doors.length;
    doors.push({ id: i + 1, x, y, color: palette[i % palette.length], cycling: i % 4 === 1, used: false });
  }

  return {
    cols,
    rows,
    tiles,
    doors,
    exit,
    drone: { x: 1, y: 1, px: 1, py: 1, facing: 'right' },
    elapsed: 0,
    points: 0,
    doorsCrossed: 0,
    invertedUntil: 0,
    blueStreak: 0,
    comboUntil: 0,
    wallsDestroyed: 0,
    penalties: 0,
    finished: false,
    failed: false,
  };
}

/** Couleur visible d'une porte a l'instant t (portes cycliques et combo). */
export function doorColorAt(door: MazeDoor, state: MazeState): DoorColor {
  let color = door.color;
  if (door.cycling) {
    const phase = Math.floor(state.elapsed / MAZE_RULES.cycleSeconds);
    color = CYCLE[(CYCLE.indexOf(door.color === 'mystery' ? 'blue' : door.color) + phase) % CYCLE.length];
  }
  // Sequence : 3 portes bleues d'affilee -> toutes les rouges deviennent bleues un temps
  if (state.elapsed < state.comboUntil && color === 'red') color = 'blue';
  return color;
}

const DELTA: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const INVERT: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function isInverted(state: MazeState): boolean {
  return state.elapsed < state.invertedUntil;
}

/** Tente de deplacer le drone d'une case. Retourne les evenements produits. */
export function moveDrone(state: MazeState, wanted: Dir, rand: () => number = Math.random): MazeEvent[] {
  if (state.finished || state.failed) return [];
  const dir = isInverted(state) ? INVERT[wanted] : wanted;
  state.drone.facing = dir;
  const [dx, dy] = DELTA[dir];
  const nx = state.drone.x + dx;
  const ny = state.drone.y + dy;
  if (state.tiles[ny]?.[nx] !== 'floor') return [];
  state.drone.x = nx;
  state.drone.y = ny;
  return resolveCell(state, rand);
}

function quadrant(state: MazeState, x: number, y: number): number {
  return (x < state.cols / 2 ? 0 : 1) + (y < state.rows / 2 ? 0 : 2);
}

function resolveCell(state: MazeState, rand: () => number): MazeEvent[] {
  const events: MazeEvent[] = [];
  const { x, y } = state.drone;

  const door = state.doors.find((d) => !d.used && d.x === x && d.y === y);
  if (door) {
    let color = doorColorAt(door, state);
    if (color === 'mystery') color = CYCLE[Math.floor(rand() * CYCLE.length)];
    door.used = true;
    state.doorsCrossed++;
    state.points += MAZE_RULES.doorPoints;

    if (color === 'blue') {
      state.points += MAZE_RULES.bluePoints;
      state.elapsed = Math.max(0, state.elapsed - MAZE_RULES.blueTimeBonus);
      state.blueStreak++;
      events.push({ type: 'door', color: door.color, effect: 'bonus', door });
      if (state.blueStreak >= 3) {
        state.blueStreak = 0;
        state.points += MAZE_RULES.comboPoints;
        state.comboUntil = state.elapsed + MAZE_RULES.comboSeconds;
        events.push({ type: 'combo' });
      }
    } else if (color === 'red') {
      state.blueStreak = 0;
      state.invertedUntil = state.elapsed + MAZE_RULES.invertSeconds;
      events.push({ type: 'door', color: door.color, effect: 'invert', door });
    } else {
      state.blueStreak = 0;
      const here = quadrant(state, x, y);
      const targets: [number, number][] = [];
      for (let ty = 1; ty < state.rows - 1; ty++) {
        for (let tx = 1; tx < state.cols - 1; tx++) {
          if (state.tiles[ty][tx] !== 'floor') continue;
          if (quadrant(state, tx, ty) === here) continue;
          if (tx === state.exit.x && ty === state.exit.y) continue;
          if (state.doors.some((d) => !d.used && d.x === tx && d.y === ty)) continue;
          targets.push([tx, ty]);
        }
      }
      const [tx, ty] = targets[Math.floor(rand() * targets.length)] ?? [1, 1];
      state.drone.x = tx;
      state.drone.y = ty;
      state.drone.px = tx;
      state.drone.py = ty;
      events.push({ type: 'door', color: door.color, effect: 'teleport', door });
    }
  }

  if (state.drone.x === state.exit.x && state.drone.y === state.exit.y) {
    state.finished = true;
    events.push({ type: 'exit' });
  }
  return events;
}

/** Tir laser dans la direction du drone. Retourne la case touchee. */
export function fireLaser(state: MazeState): { hit: { x: number; y: number } | null; events: MazeEvent[] } {
  if (state.finished || state.failed) return { hit: null, events: [] };
  const [dx, dy] = DELTA[state.drone.facing];
  let x = state.drone.x;
  let y = state.drone.y;
  for (;;) {
    x += dx;
    y += dy;
    const tile = state.tiles[y]?.[x];
    if (tile === undefined) return { hit: null, events: [] };
    if (tile === 'floor') continue;
    const border = x === 0 || y === 0 || x === state.cols - 1 || y === state.rows - 1;
    if (tile === 'cracked' && !border) {
      state.tiles[y][x] = 'floor';
      state.wallsDestroyed++;
      state.points += MAZE_RULES.wallPoints;
      return { hit: { x, y }, events: [{ type: 'wall-destroyed', x, y }] };
    }
    state.elapsed += MAZE_RULES.armoredPenalty;
    state.penalties++;
    return { hit: { x, y }, events: [{ type: 'wall-armored', x, y }] };
  }
}

/** Avance le chronometre ; renvoie un evenement si le temps est ecoule. */
export function tick(state: MazeState, dt: number): MazeEvent[] {
  if (state.finished || state.failed) return [];
  state.elapsed += dt;
  // Interpolation visuelle du drone
  const k = Math.min(1, dt * MAZE_RULES.droneSpeed * 2);
  state.drone.px += (state.drone.x - state.drone.px) * k;
  state.drone.py += (state.drone.y - state.drone.py) * k;
  if (state.elapsed >= MAZE_RULES.timeLimit) {
    state.failed = true;
    return [{ type: 'timeout' }];
  }
  return [];
}

export function finalScore(state: MazeState): number {
  if (!state.finished) return 0;
  const raw = MAZE_RULES.baseScore + state.points - Math.floor(state.elapsed * MAZE_RULES.timePenaltyPerSecond);
  return Math.max(0, Math.round(raw));
}
