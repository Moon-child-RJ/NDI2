import type { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

/* ------------------------------------------------------------------ */
/*  Constantes metier                                                  */
/* ------------------------------------------------------------------ */

export const TOTAL_DOORS = 15;
export const SENSOR_NAME = 'CHRONO-SENSOR-M46';
/** Porte 5 de l'etage 2 : salle Rave (defi "Bug dans la matrice"). */
export const RAVE_DOOR_ID = 10;
const MAX_TELEMETRY_ROWS = 2000;

/* ------------------------------------------------------------------ */
/*  Schemas de validation                                              */
/* ------------------------------------------------------------------ */

const penguinConfigSchema = z.object({
  plumage: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  belly: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  headwear: z.enum(['none', 'monocle', 'vr2035', 'cap2006']),
  accessory: z.enum(['none', 'bowtie', 'ecoscarf', 'holobadge']),
});

const doorList = z.array(z.number().int().min(1).max(TOTAL_DOORS)).max(TOTAL_DOORS);

const createVisitorSchema = z.object({
  username: z.string().trim().min(1).max(32),
  penguinConfig: penguinConfigSchema,
});

const updateVisitorSchema = z
  .object({
    username: z.string().trim().min(1).max(32),
    penguinConfig: penguinConfigSchema,
    unlockedDoors: doorList,
    visitedDoors: doorList,
    foundAnomalies: z.array(z.number().int().min(1).max(10)).max(10),
    memoryScore: z.number().int().min(0).max(100),
  })
  .partial();

const scoreSchema = z.object({
  username: z.string().trim().min(1).max(24),
  score: z.number().int().min(0).max(1_000_000),
  timeSeconds: z.number().min(0).max(36_000),
});

/** Regles du Labyrinthe des Archives Oubliees (doivent rester alignees sur le front). */
export const LASER_TIME_LIMIT = 120;
const MAX_GHOST_POINTS = 1500;

const laserScoreSchema = z
  .object({
    username: z.string().trim().min(1).max(24),
    points: z.number().int().min(0).max(50_000),
    timeLeft: z.number().min(0).max(LASER_TIME_LIMIT),
    score: z.number().int().min(0).max(100_000),
    mode: z.enum(['solo', 'duo']).default('solo'),
    ghostPath: z
      .array(z.tuple([z.number().min(0).max(40), z.number().min(0).max(40)]))
      .max(MAX_GHOST_POINTS)
      .optional(),
  })
  // Score = Points collectes + (Temps restant x 10)
  .refine((b) => Math.abs(b.score - (b.points + Math.floor(b.timeLeft * 10))) <= 1, {
    message: 'Le score doit valoir points + temps restant x 10',
    path: ['score'],
  });

const anomalySchema = z.object({
  visitorId: z.string().uuid().optional(),
  source: z.string().max(64).optional(),
});

const uuidSchema = z.string().uuid();

/* ------------------------------------------------------------------ */
/*  Utilitaires                                                        */
/* ------------------------------------------------------------------ */

const unique = (values: number[]) => Array.from(new Set(values)).sort((a, b) => a - b);

/** Enveloppe un handler async pour transmettre les erreurs a Express. */
export const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

function parseOr400<T>(schema: z.ZodType<T>, data: unknown, res: Response): T | null {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    return null;
  }
  return parsed.data;
}

/* ------------------------------------------------------------------ */
/*  Visiteurs                                                          */
/* ------------------------------------------------------------------ */

export const createVisitor = asyncHandler(async (req, res) => {
  const body = parseOr400(createVisitorSchema, req.body, res);
  if (!body) return;
  const visitor = await prisma.visitor.create({
    data: { username: body.username, penguinConfig: body.penguinConfig as Prisma.InputJsonValue },
  });
  res.status(201).json(visitor);
});

export const getVisitor = asyncHandler(async (req, res) => {
  const id = parseOr400(uuidSchema, req.params.id, res);
  if (!id) return;
  const visitor = await prisma.visitor.findUnique({ where: { id } });
  if (!visitor) {
    res.status(404).json({ error: 'VISITOR_NOT_FOUND' });
    return;
  }
  res.json(visitor);
});

export const updateVisitor = asyncHandler(async (req, res) => {
  const id = parseOr400(uuidSchema, req.params.id, res);
  if (!id) return;
  const body = parseOr400(updateVisitorSchema, req.body, res);
  if (!body) return;

  const existing = await prisma.visitor.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'VISITOR_NOT_FOUND' });
    return;
  }

  const visitor = await prisma.visitor.update({
    where: { id },
    data: {
      username: body.username,
      penguinConfig: body.penguinConfig as Prisma.InputJsonValue | undefined,
      // Les listes sont fusionnees : une porte deverrouillee le reste.
      unlockedDoors: body.unlockedDoors ? unique([...existing.unlockedDoors, ...body.unlockedDoors]) : undefined,
      visitedDoors: body.visitedDoors ? unique([...existing.visitedDoors, ...body.visitedDoors]) : undefined,
      foundAnomalies: body.foundAnomalies ? unique([...existing.foundAnomalies, ...body.foundAnomalies]) : undefined,
      memoryScore: body.memoryScore,
    },
  });
  res.json(visitor);
});

/* ------------------------------------------------------------------ */
/*  Classement du Dedale (LaserGame Evolution)                         */
/* ------------------------------------------------------------------ */

export const getLeaderboard = asyncHandler(async (_req, res) => {
  const top = await prisma.mazeScore.findMany({
    orderBy: [{ score: 'desc' }, { timeSeconds: 'asc' }],
    take: 10,
  });
  res.json(top);
});

export const postScore = asyncHandler(async (req, res) => {
  const body = parseOr400(scoreSchema, req.body, res);
  if (!body) return;
  const created = await prisma.mazeScore.create({ data: body });
  const better = await prisma.mazeScore.count({
    where: {
      OR: [
        { score: { gt: created.score } },
        { score: created.score, timeSeconds: { lt: created.timeSeconds } },
      ],
    },
  });
  res.status(201).json({ entry: created, rank: better + 1 });
});

/* ---------------- Labyrinthe laser : /api/scores/lasergame ---------------- */

export const getLaserScores = asyncHandler(async (_req, res) => {
  const top = await prisma.mazeScore.findMany({
    orderBy: [{ score: 'desc' }, { timeSeconds: 'asc' }],
    take: 10,
    select: { id: true, username: true, score: true, points: true, timeLeft: true, timeSeconds: true, mode: true, createdAt: true },
  });
  res.json(top);
});

export const postLaserScore = asyncHandler(async (req, res) => {
  const body = parseOr400(laserScoreSchema, req.body, res);
  if (!body) return;
  const created = await prisma.mazeScore.create({
    data: {
      username: body.username,
      score: body.score,
      points: body.points,
      timeLeft: body.timeLeft,
      timeSeconds: LASER_TIME_LIMIT - body.timeLeft,
      mode: body.mode,
      // le fantome n'est garde que pour les parties solo
      ghostPath: body.mode === 'solo' && body.ghostPath ? body.ghostPath : Prisma.DbNull,
    },
    select: { id: true, username: true, score: true, points: true, timeLeft: true, timeSeconds: true, mode: true, createdAt: true },
  });
  const better = await prisma.mazeScore.count({
    where: {
      OR: [
        { score: { gt: created.score } },
        { score: created.score, timeSeconds: { lt: created.timeSeconds } },
      ],
    },
  });
  res.status(201).json({ entry: created, rank: better + 1 });
});

/** Trajet du meilleur score solo, rejoue en fantome holographique. */
export const getLaserGhost = asyncHandler(async (_req, res) => {
  const best = await prisma.mazeScore.findFirst({
    where: { mode: 'solo', NOT: { ghostPath: { equals: Prisma.DbNull } } },
    orderBy: [{ score: 'desc' }, { timeSeconds: 'asc' }],
    select: { username: true, score: true, ghostPath: true },
  });
  if (!best) {
    res.status(404).json({ error: 'NO_GHOST' });
    return;
  }
  res.json(best);
});

export const deleteScore = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'INVALID_ID' });
    return;
  }
  const adminToken = process.env.ADMIN_TOKEN;
  if (!adminToken || req.header('x-admin-token') !== adminToken) {
    res.status(403).json({ error: 'FORBIDDEN' });
    return;
  }
  await prisma.mazeScore.delete({ where: { id } }).catch(() => null);
  res.status(204).end();
});

/* ------------------------------------------------------------------ */
/*  Chrono-Sensor M-46 (EPSI)                                          */
/* ------------------------------------------------------------------ */

let phase = 0;

/** Genere une mesure plausible : oscillations lentes + bruit. */
export function simulateReading(anomaly = false) {
  phase += 0.17;
  const noise = () => (Math.random() - 0.5) * 2;
  const stability = anomaly
    ? 18 + Math.random() * 20
    : 92 + Math.sin(phase) * 4 + noise() * 1.5;
  const density = anomaly ? 140 + Math.random() * 60 : 42 + Math.sin(phase * 0.6) * 9 + noise() * 3;
  const acoustic = anomaly ? 118 + Math.random() * 12 : 38 + Math.cos(phase * 0.8) * 6 + noise() * 2;
  return {
    sensorName: SENSOR_NAME,
    stabilityValue: Math.round(Math.max(0, Math.min(100, stability)) * 10) / 10,
    memoryDensity: Math.round(Math.max(0, density) * 10) / 10,
    acousticLevel: Math.round(Math.max(0, acoustic) * 10) / 10,
    anomalyDetected: anomaly,
  };
}

export async function recordTick() {
  await prisma.telemetryLog.create({ data: simulateReading(false) });
  const count = await prisma.telemetryLog.count();
  if (count > MAX_TELEMETRY_ROWS) {
    const cutoff = await prisma.telemetryLog.findMany({
      orderBy: { recordedAt: 'desc' },
      skip: MAX_TELEMETRY_ROWS,
      take: 1,
      select: { recordedAt: true },
    });
    if (cutoff[0]) {
      await prisma.telemetryLog.deleteMany({ where: { recordedAt: { lte: cutoff[0].recordedAt } } });
    }
  }
}

export const getTelemetry = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 60, 1), 300);
  const visitorId = uuidSchema.safeParse(req.query.visitorId).success ? String(req.query.visitorId) : undefined;

  const rows = await prisma.telemetryLog.findMany({
    where: visitorId
      ? { OR: [{ visitorId: null }, { visitorId }] }
      : { visitorId: null },
    orderBy: { recordedAt: 'desc' },
    take: limit,
  });

  let raveVisited = false;
  if (visitorId) {
    const visitor = await prisma.visitor.findUnique({ where: { id: visitorId }, select: { visitedDoors: true } });
    raveVisited = !!visitor?.visitedDoors.includes(RAVE_DOOR_ID);
  }

  res.json({
    sensor: SENSOR_NAME,
    raveVisited,
    anomalies: rows.filter((r) => r.anomalyDetected).length,
    readings: rows.reverse(),
  });
});

export const postAnomaly = asyncHandler(async (req, res) => {
  const body = parseOr400(anomalySchema, req.body ?? {}, res);
  if (!body) return;
  // Trois mesures consecutives : le pic des basses frequences de la salle Rave.
  const data = [0, 1, 2].map((i) => ({
    ...simulateReading(true),
    visitorId: body.visitorId ?? null,
    recordedAt: new Date(Date.now() - (2 - i) * 1000),
  }));
  await prisma.telemetryLog.createMany({ data });
  res.status(201).json({ recorded: data.length });
});
