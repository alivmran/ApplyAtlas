import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { rateLimit } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRouter } from './routes/health.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { profileRouter } from './routes/profile.routes.js';
import { jobsRouter } from './routes/jobs.routes.js';
import { applicationsRouter } from './routes/applications.routes.js';
import { outreachRouter } from './routes/outreach.routes.js';
import { opportunitiesRouter } from './routes/opportunities.routes.js';
import { quotasRouter } from './routes/quotas.routes.js';
import { notificationsRouter } from './routes/notifications.routes.js';

export function createApp() {
  const app = express();

  // Trust reverse proxy headers (Render, Railway, Cloudflare, Nginx)
  app.set('trust proxy', 1);

  // Hardened HTTP security headers
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS: allow configured frontend origin + Chrome extension capture calls with API key
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (
          origin === env.WEB_URL ||
          origin.startsWith('chrome-extension://') ||
          (env.NODE_ENV === 'development' && /^http:\/\/localhost:\d+$/.test(origin))
        ) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS policy'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-ApplyAtlas-Key'],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // Global baseline rate limit across all API routes
  app.use('/api', rateLimit({ prefix: 'global', windowSeconds: 60, maxRequests: 180 }));

  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/profile', profileRouter);
  app.use('/api/v1/jobs', jobsRouter);
  app.use('/api/v1/applications', applicationsRouter);
  app.use('/api/v1/outreach', outreachRouter);
  app.use('/api/v1/opportunities', opportunitiesRouter);
  app.use('/api/v1/quotas', quotasRouter);
  app.use('/api/v1/notifications', notificationsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);
  return app;
}
