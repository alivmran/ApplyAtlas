import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { runReminderSweep } from '../services/reminders.service.js';

export const notificationsRouter = Router();

notificationsRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({
      notifications: notifications.map((n) => ({
        ...n,
        readAt: n.readAt?.toISOString() ?? null,
        createdAt: n.createdAt.toISOString(),
      })),
    });
  })
);

notificationsRouter.post(
  '/mark-read',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : undefined;
    await prisma.notification.updateMany({
      where: {
        userId: req.user!.id,
        readAt: null,
        ...(id ? { id } : {}),
      },
      data: { readAt: new Date() },
    });
    res.json({ ok: true });
  })
);

notificationsRouter.post(
  '/sweep',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const result = await runReminderSweep();
    res.json({ ok: true, ...result });
  })
);
