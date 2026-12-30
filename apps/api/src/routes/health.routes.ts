import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { cache } from '../lib/redis.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let dbStatus: 'connected' | 'disconnected' = 'connected';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'disconnected';
  }

  res.status(dbStatus === 'connected' ? 200 : 503).json({
    service: 'applyatlas-api',
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
    database: dbStatus,
    cacheMode: cache.mode,
    timestamp: new Date().toISOString(),
  });
});
