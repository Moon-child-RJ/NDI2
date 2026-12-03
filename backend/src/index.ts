import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { prisma } from './lib/prisma';
import { visitorRoutes } from './routes/visitorRoutes';
import { leaderboardRoutes } from './routes/leaderboardRoutes';
import { iotRoutes } from './routes/iotRoutes';
import { laserScoreRoutes } from './routes/laserScoreRoutes';
import { recordTick } from './controllers/museumController';

const PORT = Number(process.env.PORT) || 3000;
const IOT_TICK_MS = Number(process.env.IOT_TICK_MS) || 5000;
const corsOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use(cors({ origin: corsOrigins.length > 0 ? corsOrigins : false }));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'up', time: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'down' });
  }
});

app.use('/api/visitors', visitorRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/iot', iotRoutes);
app.use('/api/scores/lasergame', laserScoreRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[api] erreur non geree', err);
  res.status(500).json({ error: 'INTERNAL_ERROR' });
});

const server = app.listen(PORT, () => {
  console.log(`[api] Boss Time a l'ecoute sur le port ${PORT}`);
});

// Le Chrono-Sensor M-46 emet une mesure a intervalle regulier.
const ticker = setInterval(() => {
  recordTick().catch((e) => console.error('[iot] mesure perdue', e));
}, IOT_TICK_MS);

async function shutdown() {
  clearInterval(ticker);
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
