import type { NextFunction, Request, Response } from 'express';
import { cache } from '../lib/redis.js';

export function rateLimit(options: {
  windowSeconds: number;
  maxRequests: number;
  prefix: string;
}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ??
      req.ip ??
      'unknown';

    const actor = req.user?.id ?? ip;
    const key = `rl:${options.prefix}:${actor}`;
    const { count, ttl } = await cache.incrWithTtl(key, options.windowSeconds);

    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.maxRequests - count)));
    res.setHeader('X-RateLimit-Reset', String(ttl));

    if (count > options.maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
        retryAfterSeconds: ttl,
      });
      return;
    }

    next();
  };
}
