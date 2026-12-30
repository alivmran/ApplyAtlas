import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getUserQuotaStatus } from '../middleware/quota.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const quotasRouter = Router();

quotasRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const quota = await getUserQuotaStatus(req.user!.id, req.user!.planTier);
    res.json({ quota });
  })
);
