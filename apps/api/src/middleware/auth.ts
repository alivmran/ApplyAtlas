import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sha256, verifyAccessToken } from '../lib/crypto.js';

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.aa_access as string | undefined;
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      planTier: payload.planTier,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid', code: 'TOKEN_INVALID' });
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (token) {
    try {
      const payload = verifyAccessToken(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
        planTier: payload.planTier,
      };
    } catch {
      // Ignore expired/invalid token on optional-auth routes (progressive onboarding)
    }
  }
  next();
}

/**
 * Supports either normal authenticated session OR personal Extension/Bookmarklet API key
 * via `X-ApplyAtlas-Key` header for one-click job capture from LinkedIn/Indeed tabs.
 */
export async function requireAuthOrExtensionKey(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (token) {
    try {
      const payload = verifyAccessToken(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
        planTier: payload.planTier,
      };
      next();
      return;
    } catch {
      // fall through to check extension key
    }
  }

  const extKey = req.headers['x-applyatlas-key'];
  if (typeof extKey === 'string' && extKey.startsWith('aa_ext_')) {
    const hash = sha256(extKey);
    const user = await prisma.user.findUnique({
      where: { extensionApiKeyHash: hash },
      select: { id: true, email: true, planTier: true },
    });
    if (user) {
      req.user = user;
      next();
      return;
    }
  }

  res.status(401).json({
    error: 'Authentication or valid ApplyAtlas Capture Key required.',
    code: 'UNAUTHORIZED',
  });
}
