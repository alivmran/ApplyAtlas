import { Router, type Response } from 'express';
import { LoginSchema, RegisterSchema, SmtpConfigSchema } from '@applyatlas/shared';
import { env, isProd } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  randomTokenHex,
  sha256,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyRefreshToken,
} from '../lib/crypto.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const authRouter = Router();

const REFRESH_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie('aa_access', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
    path: '/',
  });
  res.cookie('aa_refresh', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: REFRESH_TTL_MS,
    path: '/api/v1/auth',
  });
}

function clearAuthCookies(res: Response) {
  res.clearCookie('aa_access', { path: '/' });
  res.clearCookie('aa_refresh', { path: '/api/v1/auth' });
}

function serializeUser(user: {
  id: string;
  name: string;
  email: string;
  planTier: 'FREE' | 'PRO';
  encryptedSmtpConfig: string | null;
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    planTier: user.planTier,
    hasSmtpConfigured: Boolean(user.encryptedSmtpConfig),
    createdAt: user.createdAt.toISOString(),
  };
}

async function issueSession(
  user: { id: string; email: string; planTier: 'FREE' | 'PRO' },
  meta: { userAgent?: string; ipAddress?: string; familyId?: string }
) {
  const familyId = meta.familyId ?? randomTokenHex(16);
  const jti = randomTokenHex(16);
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    planTier: user.planTier,
  });
  const refreshToken = signRefreshToken({
    sub: user.id,
    familyId,
    jti,
  });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(refreshToken),
      familyId,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      userAgent: meta.userAgent?.slice(0, 200),
      ipAddress: meta.ipAddress?.slice(0, 64),
    },
  });

  return { accessToken, refreshToken };
}

authRouter.post(
  '/register',
  rateLimit({ prefix: 'auth-register', windowSeconds: 900, maxRequests: 15 }),
  validateBody(RegisterSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, planTier: 'FREE' },
    });

    const { accessToken, refreshToken } = await issueSession(user, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, accessToken, refreshToken);

    res.status(201).json({
      user: serializeUser(user),
      accessToken,
    });
  })
);

authRouter.post(
  '/login',
  rateLimit({ prefix: 'auth-login', windowSeconds: 900, maxRequests: 25 }),
  validateBody(LoginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(user.passwordHash, password);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const { accessToken, refreshToken } = await issueSession(user, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, accessToken, refreshToken);

    res.json({
      user: serializeUser(user),
      accessToken,
    });
  })
);

authRouter.post(
  '/refresh',
  rateLimit({ prefix: 'auth-refresh', windowSeconds: 300, maxRequests: 40 }),
  asyncHandler(async (req, res) => {
    const token = req.cookies?.aa_refresh as string | undefined;
    if (!token) {
      throw new AppError(401, 'Refresh token missing.', 'REFRESH_MISSING');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      clearAuthCookies(res);
      throw new AppError(401, 'Refresh token invalid or expired.', 'REFRESH_INVALID');
    }

    const tokenHash = sha256(token);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored) {
      // Possible token theft replay — revoke the entire token family
      await prisma.refreshToken.updateMany({
        where: { familyId: decoded.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      clearAuthCookies(res);
      throw new AppError(401, 'Session revoked for security. Please sign in again.', 'TOKEN_REUSE');
    }

    if (stored.revokedAt || stored.expiresAt <= new Date()) {
      await prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      clearAuthCookies(res);
      throw new AppError(401, 'Session expired. Please sign in again.', 'REFRESH_EXPIRED');
    }

    // Rotate refresh token
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const { accessToken, refreshToken } = await issueSession(stored.user, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
      familyId: stored.familyId,
    });
    setAuthCookies(res, accessToken, refreshToken);

    res.json({
      user: serializeUser(stored.user),
      accessToken,
    });
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.aa_refresh as string | undefined;
    if (token) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: sha256(token), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    clearAuthCookies(res);
    res.json({ ok: true });
  })
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    });
    if (!user) {
      throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }

    let smtpSummary: { host: string; port: number; user: string; secure: boolean } | null = null;
    if (user.encryptedSmtpConfig) {
      try {
        const parsed = JSON.parse(decryptSecret(user.encryptedSmtpConfig));
        smtpSummary = {
          host: parsed.host,
          port: parsed.port,
          user: parsed.user,
          secure: parsed.secure,
        };
      } catch {
        smtpSummary = null;
      }
    }

    res.json({
      user: serializeUser(user),
      smtpSummary,
      hasExtensionKey: Boolean(user.extensionApiKeyHash),
      googleOAuthEnabled: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    });
  })
);

/**
 * Optional standard Google Sign-In (openid email profile — no restricted Gmail audit needed).
 */
authRouter.get('/google', (_req, res) => {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    res.status(501).json({
      error:
        'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env, or sign in with email & password.',
      code: 'GOOGLE_OAUTH_NOT_CONFIGURED',
    });
    return;
  }

  const state = randomTokenHex(16);
  res.cookie('aa_oauth_state', state, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/api/v1/auth',
  });

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
  url.searchParams.set('redirect_uri', env.GOOGLE_CALLBACK_URL);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  res.redirect(url.toString());
});

authRouter.get(
  '/google/callback',
  asyncHandler(async (req, res) => {
    const { code, state } = req.query;
    const savedState = req.cookies?.aa_oauth_state as string | undefined;
    res.clearCookie('aa_oauth_state', { path: '/api/v1/auth' });

    if (!code || typeof code !== 'string' || !state || state !== savedState) {
      res.redirect(`${env.WEB_URL}/login?error=oauth_state_mismatch`);
      return;
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: env.GOOGLE_CALLBACK_URL,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      res.redirect(`${env.WEB_URL}/login?error=oauth_token_exchange_failed`);
      return;
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      res.redirect(`${env.WEB_URL}/login?error=oauth_profile_failed`);
      return;
    }

    const profile = (await profileRes.json()) as {
      sub: string;
      email: string;
      name?: string;
    };

    const email = profile.email.toLowerCase();
    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId: profile.sub }, { email }] },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: profile.name ?? email.split('@')[0] ?? 'ApplyAtlas User',
          googleId: profile.sub,
          planTier: 'FREE',
        },
      });
    } else if (!user.googleId) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { googleId: profile.sub },
      });
    }

    const { accessToken, refreshToken } = await issueSession(user, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, accessToken, refreshToken);
    res.redirect(`${env.WEB_URL}/dashboard`);
  })
);

/**
 * Encrypted personal SMTP settings (AES-256-GCM at rest)
 */
authRouter.put(
  '/smtp',
  requireAuth,
  validateBody(SmtpConfigSchema),
  asyncHandler(async (req, res) => {
    const encrypted = encryptSecret(JSON.stringify(req.body));
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { encryptedSmtpConfig: encrypted },
    });
    res.json({
      ok: true,
      hasSmtpConfigured: true,
      smtpSummary: {
        host: req.body.host,
        port: req.body.port,
        user: req.body.user,
        secure: req.body.secure,
      },
    });
  })
);

authRouter.delete(
  '/smtp',
  requireAuth,
  asyncHandler(async (req, res) => {
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { encryptedSmtpConfig: null },
    });
    res.json({ ok: true, hasSmtpConfigured: false });
  })
);

/**
 * Rotate personal Capture API Key for Chrome Extension / Bookmarklet one-click job capture.
 */
authRouter.post(
  '/extension-key',
  requireAuth,
  asyncHandler(async (req, res) => {
    const plainKey = `aa_ext_${randomTokenHex(24)}`;
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { extensionApiKeyHash: sha256(plainKey) },
    });
    res.status(201).json({
      apiKey: plainKey,
      note: 'Store this key in your bookmarklet or companion extension. It will only be shown once.',
    });
  })
);
