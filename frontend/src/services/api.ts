import type { LaserGhost, LaserScore, PenguinConfig, TelemetryReading, TelemetryResponse, VisitorState } from '../types/museum';

/* =====================================================================
   Couche d'acces HTTP au backend.
   Chaque appel dispose d'un repli local (localStorage / simulation)
   pour que le musee reste jouable meme sans API (demo statique).
   ===================================================================== */

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';
const LOCAL_SCORES_KEY = 'chrono-musee:laser-scores';
const REQUEST_TIMEOUT_MS = 4000;

let online: boolean | null = null;
const listeners = new Set<(value: boolean) => void>();

function setOnline(value: boolean) {
  if (online === value) return;
  online = value;
  listeners.forEach((l) => l(value));
}

export function onConnectivityChange(listener: (value: boolean) => void): () => void {
  listeners.add(listener);
  if (online !== null) listener(online);
  return () => listeners.delete(listener);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    const isJson = res.headers.get('content-type')?.includes('application/json');
    if (!isJson) throw new Error(`Reponse non JSON (${res.status})`);
    if (!res.ok) {
      setOnline(true);
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, (body as { error?: string }).error ?? 'HTTP_ERROR');
    }
    setOnline(true);
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } catch (err) {
    if (!(err instanceof ApiError)) setOnline(false);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export class ApiError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

/* ---------------- Visiteurs ---------------- */

interface VisitorDto {
  id: string;
  username: string;
  penguinConfig: PenguinConfig;
  unlockedDoors: number[];
  visitedDoors: number[];
  foundAnomalies: number[];
  memoryScore: number;
}

export async function createVisitor(username: string, penguinConfig: PenguinConfig): Promise<VisitorDto | null> {
  try {
    return await request<VisitorDto>('/visitors', {
      method: 'POST',
      body: JSON.stringify({ username, penguinConfig }),
    });
  } catch {
    return null;
  }
}

export async function fetchVisitor(id: string): Promise<VisitorDto | null> {
  try {
    return await request<VisitorDto>(`/visitors/${id}`);
  } catch {
    return null;
  }
}

export async function saveVisitor(
  id: string,
  state: Pick<VisitorState, 'username' | 'penguin' | 'unlockedDoors' | 'visitedDoors' | 'foundAnomalies' | 'memoryScore'>,
): Promise<boolean> {
  try {
    await request(`/visitors/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        username: state.username,
        penguinConfig: state.penguin,
        unlockedDoors: state.unlockedDoors,
        visitedDoors: state.visitedDoors,
        foundAnomalies: state.foundAnomalies,
        memoryScore: Math.round(state.memoryScore),
      }),
    });
    return true;
  } catch {
    return false;
  }
}

/* ---------------- Labyrinthe des Archives Oubliees : /api/scores/lasergame ---------------- */

const LOCAL_GHOST_KEY = 'chrono-musee:laser-ghost';

function readLocalScores(): LaserScore[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SCORES_KEY) ?? '[]') as LaserScore[];
  } catch {
    return [];
  }
}

const sortScores = (scores: LaserScore[]) =>
  [...scores].sort((a, b) => b.score - a.score || a.timeSeconds - b.timeSeconds);

/** Top 10 des Conservateurs (repli local si l'API est injoignable). */
export async function fetchLaserScores(): Promise<{ scores: LaserScore[]; source: 'server' | 'local' }> {
  try {
    const scores = await request<LaserScore[]>('/scores/lasergame');
    return { scores, source: 'server' };
  } catch {
    return { scores: sortScores(readLocalScores()).slice(0, 10), source: 'local' };
  }
}

export interface LaserScoreInput {
  username: string;
  points: number;
  timeLeft: number;
  score: number;
  mode: 'solo' | 'duo';
  ghostPath?: [number, number][];
}

export async function submitLaserScore(input: LaserScoreInput): Promise<{ rank: number; source: 'server' | 'local' }> {
  try {
    const res = await request<{ rank: number }>('/scores/lasergame', { method: 'POST', body: JSON.stringify(input) });
    return { rank: res.rank, source: 'server' };
  } catch {
    const entry: LaserScore = {
      id: Date.now(),
      username: input.username,
      score: input.score,
      points: input.points,
      timeLeft: input.timeLeft,
      timeSeconds: 120 - input.timeLeft,
      mode: input.mode,
      createdAt: new Date().toISOString(),
    };
    const all = sortScores([...readLocalScores(), entry]).slice(0, 50);
    localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(all));
    // fantome local : meilleur trajet solo de cet appareil
    if (input.mode === 'solo' && input.ghostPath) {
      const current = readLocalGhost();
      if (!current || current.score < input.score) {
        localStorage.setItem(LOCAL_GHOST_KEY, JSON.stringify({ username: input.username, score: input.score, ghostPath: input.ghostPath }));
      }
    }
    return { rank: all.findIndex((s) => s.id === entry.id) + 1, source: 'local' };
  }
}

function readLocalGhost(): LaserGhost | null {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_GHOST_KEY) ?? 'null') as LaserGhost | null;
  } catch {
    return null;
  }
}

/** Trajet du recordman pour le replay fantome. */
export async function fetchLaserGhost(): Promise<LaserGhost | null> {
  try {
    return await request<LaserGhost>('/scores/lasergame/ghost');
  } catch {
    return readLocalGhost();
  }
}

/* ---------------- Chrono-Sensor M-46 ---------------- */

let localPhase = 0;
let localId = 1;
const localHistory: TelemetryReading[] = [];
let localAnomalyInjected = false;

function localReading(anomaly: boolean, at: Date): TelemetryReading {
  localPhase += 0.17;
  const n = () => (Math.random() - 0.5) * 2;
  return {
    id: localId++,
    sensorName: 'CHRONO-SENSOR-M46',
    stabilityValue: anomaly ? 18 + Math.random() * 20 : 92 + Math.sin(localPhase) * 4 + n() * 1.5,
    memoryDensity: anomaly ? 140 + Math.random() * 60 : 42 + Math.sin(localPhase * 0.6) * 9 + n() * 3,
    acousticLevel: anomaly ? 118 + Math.random() * 12 : 38 + Math.cos(localPhase * 0.8) * 6 + n() * 2,
    anomalyDetected: anomaly,
    recordedAt: at.toISOString(),
  };
}

function simulateLocalTelemetry(limit: number, raveVisited: boolean): TelemetryResponse {
  const now = Date.now();
  if (localHistory.length === 0) {
    for (let i = limit; i > 0; i--) localHistory.push(localReading(false, new Date(now - i * 5000)));
  } else {
    localHistory.push(localReading(false, new Date(now)));
  }
  if (raveVisited && !localAnomalyInjected) {
    localAnomalyInjected = true;
    const idx = Math.max(0, localHistory.length - 12);
    for (let k = 0; k < 3; k++) {
      const at = localHistory[idx + k]?.recordedAt ?? new Date(now).toISOString();
      localHistory[idx + k] = { ...localReading(true, new Date(at)), id: localId++ };
    }
  }
  while (localHistory.length > 300) localHistory.shift();
  const readings = localHistory.slice(-limit);
  return {
    sensor: 'CHRONO-SENSOR-M46',
    raveVisited,
    anomalies: readings.filter((r) => r.anomalyDetected).length,
    readings,
  };
}

export async function fetchTelemetry(
  visitorId: string | null,
  raveVisitedLocally: boolean,
  limit = 60,
): Promise<TelemetryResponse & { source: 'server' | 'local' }> {
  try {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (visitorId) qs.set('visitorId', visitorId);
    const res = await request<TelemetryResponse>(`/iot/telemetry?${qs.toString()}`);
    return { ...res, raveVisited: res.raveVisited || raveVisitedLocally, source: 'server' };
  } catch {
    return { ...simulateLocalTelemetry(limit, raveVisitedLocally), source: 'local' };
  }
}

export async function reportRaveAnomaly(visitorId: string | null): Promise<void> {
  try {
    await request('/iot/anomaly', {
      method: 'POST',
      body: JSON.stringify(visitorId ? { visitorId, source: 'rave-room' } : { source: 'rave-room' }),
    });
  } catch {
    // Le repli local injecte le pic lors de la prochaine lecture.
  }
}
