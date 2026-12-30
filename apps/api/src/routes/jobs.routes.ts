import { Router } from 'express';
import {
  JobFilterQuerySchema,
  LinkDropRequestSchema,
  type MasterProfileInput,
} from '@applyatlas/shared';
import { prisma } from '../lib/prisma.js';
import { sha256 } from '../lib/crypto.js';
import { optionalAuth, requireAuthOrExtensionKey } from '../middleware/auth.js';
import { enforceQuota } from '../middleware/quota.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { extractJobPayload } from '../services/extractor.service.js';
import { computeMatchScores } from '../services/matching.service.js';
import { DEV_CURATED_JOBS } from '../data/curated.js';
import { isProd } from '../config/env.js';

export const jobsRouter = Router();

function toProfileInput(profile: {
  headline: string;
  summary: string;
  city: string;
  yearsOfExperience: number;
  cgpa: number | null;
  skills: string[];
  education: unknown;
  experience: unknown;
  projects: unknown;
  links: unknown;
  targetCountries: string[];
  languageTest: unknown;
}): MasterProfileInput {
  return {
    headline: profile.headline,
    summary: profile.summary,
    city: profile.city,
    yearsOfExperience: profile.yearsOfExperience,
    cgpa: profile.cgpa,
    skills: profile.skills,
    education: (profile.education as MasterProfileInput['education']) ?? [],
    experience: (profile.experience as MasterProfileInput['experience']) ?? [],
    projects: (profile.projects as MasterProfileInput['projects']) ?? [],
    links: (profile.links as MasterProfileInput['links']) ?? {},
    targetCountries: profile.targetCountries,
    languageTest: (profile.languageTest as MasterProfileInput['languageTest']) ?? { test: 'NONE' },
  };
}

/**
 * GET /api/v1/jobs — Curated Pakistan SE Job Feed + user's imported jobs with pagination & filters.
 */
jobsRouter.get(
  '/',
  optionalAuth,
  validateQuery(JobFilterQuerySchema),
  asyncHandler(async (req, res) => {
    const { stack, city, badge, freshnessDays, q, page, limit } = req.query as unknown as {
      stack?: string;
      city?: string;
      badge?: 'LOCAL_PK' | 'REMOTE_GLOBAL' | 'SPONSOR_FRIENDLY' | 'WORK_PERMIT_REQUIRED' | 'UNCLEAR';
      freshnessDays?: number;
      q?: string;
      page: number;
      limit: number;
    };

    const where: Record<string, unknown> = {
      OR: req.user
        ? [{ isCurated: true }, { createdByUserId: req.user.id }]
        : [{ isCurated: true }],
    };

    if (badge) where.realismBadge = badge;
    if (city) {
      where.OR = undefined;
      where.AND = [
        {
          OR: req.user
            ? [{ isCurated: true }, { createdByUserId: req.user.id }]
            : [{ isCurated: true }],
        },
        {
          OR: [
            { city: { contains: city, mode: 'insensitive' } },
            { workMode: { contains: city, mode: 'insensitive' } },
          ],
        },
      ];
    }
    if (stack) {
      where.stack = { has: stack };
    }
    if (freshnessDays) {
      where.postedAt = { gte: new Date(Date.now() - freshnessDays * 24 * 60 * 60 * 1000) };
    }
    if (q) {
      const existingAnd = Array.isArray(where.AND) ? (where.AND as unknown[]) : [];
      where.AND = [
        ...existingAnd,
        {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { company: { contains: q, mode: 'insensitive' } },
            { rawJD: { contains: q, mode: 'insensitive' } },
          ],
        },
      ];
    }

    try {
      const [total, items, profile] = await Promise.all([
        prisma.job.count({ where }),
        prisma.job.findMany({
          where,
          orderBy: [{ postedAt: 'desc' }, { createdAt: 'desc' }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        req.user
          ? prisma.masterProfile.findUnique({ where: { userId: req.user.id } })
          : Promise.resolve(null),
      ]);

      const profileInput = profile ? toProfileInput(profile) : null;
      const jobs = items.map((job) => ({
        ...job,
        postedAt: job.postedAt.toISOString(),
        createdAt: job.createdAt.toISOString(),
        matchScores: profileInput
          ? computeMatchScores({
              profile: profileInput,
              job: {
                title: job.title,
                stack: job.stack,
                city: job.city,
                rawJD: job.rawJD,
                realismBadge: job.realismBadge,
              },
            })
          : null,
      }));

      res.json({
        jobs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    } catch (err) {
      if (isProd) throw err;
      const filtered = DEV_CURATED_JOBS.filter((j) => {
        if (badge && j.realismBadge !== badge) return false;
        if (stack && !j.stack.includes(stack)) return false;
        if (
          city &&
          !j.city.toLowerCase().includes(city.toLowerCase()) &&
          !j.workMode.toLowerCase().includes(city.toLowerCase())
        ) {
          return false;
        }
        if (
          freshnessDays &&
          new Date(j.postedAt).getTime() < Date.now() - freshnessDays * 86400 * 1000
        ) {
          return false;
        }
        if (
          q &&
          !`${j.title} ${j.company} ${j.rawJD}`.toLowerCase().includes(q.toLowerCase())
        ) {
          return false;
        }
        return true;
      });
      const sliced = filtered.slice((page - 1) * limit, page * limit);
      res.json({
        jobs: sliced.map((j) => ({ ...j, matchScores: null })),
        devFallback: true,
        pagination: {
          page,
          limit,
          total: filtered.length,
          totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
        },
      });
    }
  })
);

/**
 * POST /api/v1/jobs/extract — Progressive Onboarding Guest Trial OR Signed-In Link-Drop / Manual Paste.
 * Protected against SSRF, cached by SHA-256 JD hash, gracefully falls back to raw JD paste on login walls.
 */
jobsRouter.post(
  '/extract',
  optionalAuth,
  rateLimit({ prefix: 'job-extract', windowSeconds: 300, maxRequests: 25 }),
  enforceQuota('extract', true),
  validateBody(LinkDropRequestSchema),
  asyncHandler(async (req, res) => {
    const outcome = await extractJobPayload(req.body);
    if (outcome.blocked || !outcome.extracted) {
      res.status(200).json({
        blocked: true,
        needsManualPaste: true,
        blockReason: outcome.blockReason,
        job: null,
      });
      return;
    }

    const ex = outcome.extracted;
    const jdHash = sha256(`${ex.title.toLowerCase()}|${ex.company.toLowerCase()}|${ex.rawJD.slice(0, 4000)}`);
    const sourceUrlHash = ex.sourceUrl ? sha256(ex.sourceUrl) : null;

    // Guest progressive onboarding preview (returns full badge + analysis without saving to DB)
    if (!req.user) {
      const sampleProfile: MasterProfileInput = {
        headline: 'BS Software Engineering Student (Sample Profile)',
        summary: 'Software engineering student building web apps with TypeScript, React, Node.js, and SQL.',
        city: 'Lahore',
        yearsOfExperience: 0.5,
        cgpa: 3.3,
        skills: ['TypeScript', 'JavaScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'MongoDB', 'Git'],
        education: [],
        experience: [],
        projects: [],
        links: {},
        targetCountries: ['Germany', 'United Kingdom'],
        languageTest: { test: 'NONE' },
      };

      const previewScores = computeMatchScores({
        profile: sampleProfile,
        job: {
          title: ex.title,
          stack: ex.stack,
          city: ex.city,
          rawJD: ex.rawJD,
          realismBadge: ex.realismBadge,
        },
      });

      res.status(200).json({
        blocked: false,
        needsManualPaste: false,
        guestPreview: true,
        cached: outcome.cached,
        job: {
          id: `preview-${jdHash.slice(0, 12)}`,
          ...ex,
          ingestionMethod: req.body.ingestionMethod ?? (req.body.url ? 'LINK_DROP' : 'MANUAL_PASTE'),
          isCurated: false,
          matchScores: previewScores,
          postedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    // Deduplicate user's previously imported job by sourceUrlHash or jdHash
    const duplicate = await prisma.job.findFirst({
      where: {
        createdByUserId: req.user.id,
        OR: [
          ...(sourceUrlHash ? [{ sourceUrlHash }] : []),
          { jdHash },
        ],
      },
    });

    const job =
      duplicate ??
      (await prisma.job.create({
        data: {
          createdByUserId: req.user.id,
          sourceUrl: ex.sourceUrl,
          sourceUrlHash,
          jdHash,
          ingestionMethod: req.body.ingestionMethod ?? (req.body.url ? 'LINK_DROP' : 'MANUAL_PASTE'),
          title: ex.title,
          company: ex.company,
          city: ex.city,
          workMode: ex.workMode,
          stack: ex.stack,
          recruiterEmail: ex.recruiterEmail,
          rawJD: ex.rawJD,
          realismBadge: ex.realismBadge,
          realismReason: ex.realismReason,
          isCurated: false,
        },
      }));

    const profile = await prisma.masterProfile.findUnique({ where: { userId: req.user.id } });
    const matchScores = profile
      ? computeMatchScores({
          profile: toProfileInput(profile),
          job: {
            title: job.title,
            stack: job.stack,
            city: job.city,
            rawJD: job.rawJD,
            realismBadge: job.realismBadge,
          },
        })
      : null;

    res.status(duplicate ? 200 : 201).json({
      blocked: false,
      needsManualPaste: false,
      deduplicated: Boolean(duplicate),
      cached: outcome.cached,
      quota: res.locals.quota,
      job: {
        ...job,
        matchScores,
        postedAt: job.postedAt.toISOString(),
        createdAt: job.createdAt.toISOString(),
      },
    });
  })
);

/**
 * POST /api/v1/jobs/capture — One-Click Chrome Extension / Bookmarklet Capture Endpoint (SRS Section 3.1).
 * Accepts either normal session cookie OR personal `X-ApplyAtlas-Key` header.
 */
jobsRouter.post(
  '/capture',
  requireAuthOrExtensionKey,
  rateLimit({ prefix: 'job-capture', windowSeconds: 300, maxRequests: 30 }),
  validateBody(LinkDropRequestSchema),
  asyncHandler(async (req, res) => {
    const outcome = await extractJobPayload({
      ...req.body,
      rawText: req.body.rawText,
    });

    if (!outcome.extracted) {
      throw new AppError(400, outcome.blockReason ?? 'Could not capture job payload.', 'CAPTURE_FAILED');
    }

    const ex = outcome.extracted;
    const jdHash = sha256(`${ex.title.toLowerCase()}|${ex.company.toLowerCase()}|${ex.rawJD.slice(0, 4000)}`);
    const sourceUrlHash = ex.sourceUrl ? sha256(ex.sourceUrl) : null;

    const existing = await prisma.job.findFirst({
      where: {
        createdByUserId: req.user!.id,
        OR: [...(sourceUrlHash ? [{ sourceUrlHash }] : []), { jdHash }],
      },
    });

    const job =
      existing ??
      (await prisma.job.create({
        data: {
          createdByUserId: req.user!.id,
          sourceUrl: ex.sourceUrl,
          sourceUrlHash,
          jdHash,
          ingestionMethod: 'EXTENSION',
          title: ex.title,
          company: ex.company,
          city: ex.city,
          workMode: ex.workMode,
          stack: ex.stack,
          recruiterEmail: ex.recruiterEmail,
          rawJD: ex.rawJD,
          realismBadge: ex.realismBadge,
          realismReason: ex.realismReason,
          isCurated: false,
        },
      }));

    res.status(existing ? 200 : 201).json({
      captured: true,
      deduplicated: Boolean(existing),
      job: {
        ...job,
        postedAt: job.postedAt.toISOString(),
        createdAt: job.createdAt.toISOString(),
      },
    });
  })
);
