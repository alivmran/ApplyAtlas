import type { NextFunction, Request, Response } from 'express';
import type { QuotaStatus } from '@applyatlas/shared';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { cache } from '../lib/redis.js';

export type QuotaKind = 'ai' | 'extract';

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getNextUtcMidnightIso(): string {
  const now = new Date();
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
  );
  return next.toISOString();
}

export function getPlanLimits(planTier: 'FREE' | 'PRO') {
  return planTier === 'PRO'
    ? {
        aiTailoringLimit: env.PRO_DAILY_AI_LIMIT,
        urlExtractionsLimit: env.PRO_DAILY_EXTRACT_LIMIT,
      }
    : {
        aiTailoringLimit: env.FREE_DAILY_AI_LIMIT,
        urlExtractionsLimit: env.FREE_DAILY_EXTRACT_LIMIT,
      };
}

export async function getUserQuotaStatus(
  userId: string,
  planTier: 'FREE' | 'PRO'
): Promise<QuotaStatus> {
  const dateKey = getTodayDateKey();
  const limits = getPlanLimits(planTier);

  const row = await prisma.quotaUsage.findUnique({
    where: { userId_dateKey: { userId, dateKey } },
  });

  return {
    planTier,
    dateKey,
    aiTailoringUsed: row?.aiTailoringUsed ?? 0,
    aiTailoringLimit: limits.aiTailoringLimit,
    urlExtractionsUsed: row?.urlExtractionsUsed ?? 0,
    urlExtractionsLimit: limits.urlExtractionsLimit,
    resetsAtIso: getNextUtcMidnightIso(),
  };
}

export async function consumeQuota(
  userId: string,
  planTier: 'FREE' | 'PRO',
  kind: QuotaKind
): Promise<{ allowed: boolean; status: QuotaStatus }> {
  const dateKey = getTodayDateKey();
  const limits = getPlanLimits(planTier);
  const maxAllowed = kind === 'ai' ? limits.aiTailoringLimit : limits.urlExtractionsLimit;

  // Fast distributed guard via Redis (with memory fallback) before touching Postgres
  const redisKey = `quota:${kind}:${userId}:${dateKey}`;
  const secondsUntilReset = Math.max(
    60,
    Math.ceil((new Date(getNextUtcMidnightIso()).getTime() - Date.now()) / 1000)
  );

  const existing = await prisma.quotaUsage.upsert({
    where: { userId_dateKey: { userId, dateKey } },
    create: { userId, dateKey, aiTailoringUsed: 0, urlExtractionsUsed: 0 },
    update: {},
  });

  const currentUsed = kind === 'ai' ? existing.aiTailoringUsed : existing.urlExtractionsUsed;
  if (currentUsed >= maxAllowed) {
    return {
      allowed: false,
      status: {
        planTier,
        dateKey,
        aiTailoringUsed: existing.aiTailoringUsed,
        aiTailoringLimit: limits.aiTailoringLimit,
        urlExtractionsUsed: existing.urlExtractionsUsed,
        urlExtractionsLimit: limits.urlExtractionsLimit,
        resetsAtIso: getNextUtcMidnightIso(),
      },
    };
  }

  await cache.incrWithTtl(redisKey, secondsUntilReset);

  const updated = await prisma.quotaUsage.update({
    where: { userId_dateKey: { userId, dateKey } },
    data:
      kind === 'ai'
        ? { aiTailoringUsed: { increment: 1 } }
        : { urlExtractionsUsed: { increment: 1 } },
  });

  return {
    allowed: true,
    status: {
      planTier,
      dateKey,
      aiTailoringUsed: updated.aiTailoringUsed,
      aiTailoringLimit: limits.aiTailoringLimit,
      urlExtractionsUsed: updated.urlExtractionsUsed,
      urlExtractionsLimit: limits.urlExtractionsLimit,
      resetsAtIso: getNextUtcMidnightIso(),
    },
  };
}

/**
 * Middleware enforcing per-user daily quotas, or 1 guest trial per IP for progressive onboarding.
 */
export function enforceQuota(kind: QuotaKind, allowGuestTrial = false) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      if (!allowGuestTrial) {
        res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
        return;
      }
      const ip = req.ip ?? 'guest';
      const key = `guest-trial:${kind}:${ip}:${getTodayDateKey()}`;
      const { count } = await cache.incrWithTtl(key, 86400);
      if (count > 3) {
        res.status(429).json({
          error:
            'You have used your guest preview allowance. Create a free ApplyAtlas account to continue with daily quotas.',
          code: 'GUEST_TRIAL_LIMIT',
        });
        return;
      }
      next();
      return;
    }

    const result = await consumeQuota(req.user.id, req.user.planTier, kind);
    if (!result.allowed) {
      res.status(429).json({
        error:
          kind === 'ai'
            ? `Daily AI tailoring limit (${result.status.aiTailoringLimit}) reached. Your quota resets at UTC midnight.`
            : `Daily URL extraction limit (${result.status.urlExtractionsLimit}) reached. Paste the raw job description directly or wait for UTC midnight reset.`,
        code: 'QUOTA_EXCEEDED',
        quota: result.status,
      });
      return;
    }

    res.locals.quota = result.status;
    next();
  };
}
