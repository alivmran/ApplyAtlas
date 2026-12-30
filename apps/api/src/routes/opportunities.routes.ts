import { Router } from 'express';
import {
  OpportunityQaRequestSchema,
  RoadmapMatchRequestSchema,
  SaveRoadmapSchema,
  type ChecklistItem,
  type EligibilityRules,
} from '@applyatlas/shared';
import { prisma } from '../lib/prisma.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { enforceQuota } from '../middleware/quota.js';
import { validateBody } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  answerGroundedOpportunityQuestion,
  evaluateOpportunityFit,
} from '../services/opportunity.service.js';
import { DEV_CURATED_OPPORTUNITIES } from '../data/curated.js';
import { isProd } from '../config/env.js';

export const opportunitiesRouter = Router();

/**
 * GET /api/v1/opportunities — Public curated global opportunities directory (SEO-friendly).
 */
opportunitiesRouter.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const country = typeof req.query.country === 'string' ? req.query.country.trim() : undefined;
    const trackType =
      typeof req.query.trackType === 'string' &&
      ['STUDY', 'SCHOLARSHIP', 'WORK_VISA'].includes(req.query.trackType)
        ? (req.query.trackType as 'STUDY' | 'SCHOLARSHIP' | 'WORK_VISA')
        : undefined;

    try {
      const [opportunities, userRoadmaps] = await Promise.all([
        prisma.opportunity.findMany({
          where: {
            ...(country ? { country: { contains: country, mode: 'insensitive' } } : {}),
            ...(trackType ? { trackType } : {}),
          },
          orderBy: [{ country: 'asc' }, { deadline: 'asc' }],
        }),
        req.user
          ? prisma.userRoadmap.findMany({ where: { userId: req.user.id } })
          : Promise.resolve([]),
      ]);

      const roadmapMap = new Map(userRoadmaps.map((r) => [r.opportunityId, r]));

      res.json({
        opportunities: opportunities.map((o) => ({
          ...o,
          deadline: o.deadline?.toISOString() ?? null,
          lastVerifiedAt: o.lastVerifiedAt.toISOString(),
          savedRoadmap: roadmapMap.get(o.id) ?? null,
        })),
      });
    } catch (err) {
      if (isProd) throw err;
      const filtered = DEV_CURATED_OPPORTUNITIES.filter((o) => {
        if (country && !o.country.toLowerCase().includes(country.toLowerCase())) return false;
        if (trackType && o.trackType !== trackType) return false;
        return true;
      });
      res.json({
        devFallback: true,
        opportunities: filtered.map((o) => ({ ...o, savedRoadmap: null })),
      });
    }
  })
);

/**
 * POST /api/v1/opportunities/match — "Where You Want to Go" Goal-to-Roadmap Matcher (Guest + Signed-In).
 */
opportunitiesRouter.post(
  '/match',
  optionalAuth,
  validateBody(RoadmapMatchRequestSchema),
  asyncHandler(async (req, res) => {
    const { country, trackType, cgpa, yearsOfExperience, ieltsScore, hasLanguageTest } = req.body;

    try {
      const matches = await prisma.opportunity.findMany({
        where: {
          country: { contains: country, mode: 'insensitive' },
          ...(trackType ? { trackType } : {}),
        },
        orderBy: { deadline: 'asc' },
      });

      const pool =
        matches.length > 0
          ? matches
          : await prisma.opportunity.findMany({
              where: trackType ? { trackType } : {},
              orderBy: { country: 'asc' },
            });

      const userRoadmaps = req.user
        ? await prisma.userRoadmap.findMany({ where: { userId: req.user.id } })
        : [];
      const roadmapMap = new Map(userRoadmaps.map((r) => [r.opportunityId, r]));

      const ranked = pool
        .map((opp) => {
          const fit = evaluateOpportunityFit(
            {
              title: opp.title,
              country: opp.country,
              eligibilityRules: opp.eligibilityRules as unknown as EligibilityRules,
              checklistItems: opp.checklistItems as unknown as ChecklistItem[],
            },
            { cgpa, yearsOfExperience, ieltsScore, hasLanguageTest }
          );
          return {
            ...opp,
            deadline: opp.deadline?.toISOString() ?? null,
            lastVerifiedAt: opp.lastVerifiedAt.toISOString(),
            fit,
            savedRoadmap: roadmapMap.get(opp.id) ?? null,
          };
        })
        .sort((a, b) => b.fit.fitScore - a.fit.fitScore);

      res.json({
        exactCountryMatch: matches.length > 0,
        results: ranked,
      });
    } catch (err) {
      if (isProd) throw err;
      const matches = DEV_CURATED_OPPORTUNITIES.filter(
        (o) =>
          o.country.toLowerCase().includes(country.toLowerCase()) &&
          (!trackType || o.trackType === trackType)
      );
      const pool =
        matches.length > 0
          ? matches
          : DEV_CURATED_OPPORTUNITIES.filter((o) => !trackType || o.trackType === trackType);
      const ranked = pool
        .map((opp) => ({
          ...opp,
          fit: evaluateOpportunityFit(opp, {
            cgpa,
            yearsOfExperience,
            ieltsScore,
            hasLanguageTest,
          }),
          savedRoadmap: null,
        }))
        .sort((a, b) => b.fit.fitScore - a.fit.fitScore);

      res.json({
        devFallback: true,
        exactCountryMatch: matches.length > 0,
        results: ranked,
      });
    }
  })
);

/**
 * GET /api/v1/opportunities/roadmaps/mine — User's saved roadmaps with checklist progress.
 */
opportunitiesRouter.get(
  '/roadmaps/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const roadmaps = await prisma.userRoadmap.findMany({
      where: { userId: req.user!.id },
      include: { opportunity: true },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ roadmaps });
  })
);

/**
 * PUT /api/v1/opportunities/roadmaps — Save or update checklist checkboxes & reminder preference (SRS AC #4).
 */
opportunitiesRouter.put(
  '/roadmaps',
  requireAuth,
  validateBody(SaveRoadmapSchema),
  asyncHandler(async (req, res) => {
    const { opportunityId, completedChecklistIds, savedNotes, reminderEnabled } = req.body;
    const [opp, profile] = await Promise.all([
      prisma.opportunity.findUnique({ where: { id: opportunityId } }),
      prisma.masterProfile.findUnique({ where: { userId: req.user!.id } }),
    ]);

    if (!opp) {
      throw new AppError(404, 'Opportunity not found.', 'OPPORTUNITY_NOT_FOUND');
    }

    const lang = (profile?.languageTest as { test?: string; score?: string } | null) ?? null;
    const ieltsScore =
      lang?.test === 'IELTS' && lang.score ? Number.parseFloat(lang.score) : undefined;

    const fit = evaluateOpportunityFit(
      {
        title: opp.title,
        country: opp.country,
        eligibilityRules: opp.eligibilityRules as unknown as EligibilityRules,
        checklistItems: opp.checklistItems as unknown as ChecklistItem[],
      },
      {
        cgpa: profile?.cgpa ?? undefined,
        yearsOfExperience: profile?.yearsOfExperience ?? 0,
        ieltsScore: Number.isNaN(ieltsScore) ? undefined : ieltsScore,
        hasLanguageTest: Boolean(lang && lang.test !== 'NONE'),
      }
    );

    const roadmap = await prisma.userRoadmap.upsert({
      where: {
        userId_opportunityId: { userId: req.user!.id, opportunityId },
      },
      update: {
        fitStatus: fit.fitStatus,
        fitSummary: fit.fitSummary,
        completedChecklistIds,
        savedNotes,
        reminderEnabled,
      },
      create: {
        userId: req.user!.id,
        opportunityId,
        fitStatus: fit.fitStatus,
        fitSummary: fit.fitSummary,
        completedChecklistIds,
        savedNotes,
        reminderEnabled,
      },
      include: { opportunity: true },
    });

    res.json({ roadmap });
  })
);

/**
 * GET /api/v1/opportunities/:id — Detailed single opportunity + saved checklist state.
 */
opportunitiesRouter.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    try {
      const opp = await prisma.opportunity.findFirst({
        where: { OR: [{ id }, { slug: id }] },
      });
      if (!opp) {
        throw new AppError(404, 'Opportunity not found.', 'OPPORTUNITY_NOT_FOUND');
      }

      const [roadmap, profile] = await Promise.all([
        req.user
          ? prisma.userRoadmap.findUnique({
              where: { userId_opportunityId: { userId: req.user.id, opportunityId: opp.id } },
            })
          : Promise.resolve(null),
        req.user
          ? prisma.masterProfile.findUnique({ where: { userId: req.user.id } })
          : Promise.resolve(null),
      ]);

      const lang = (profile?.languageTest as { test?: string; score?: string } | null) ?? null;
      const parsedIelts =
        lang?.test === 'IELTS' && lang.score ? Number.parseFloat(lang.score) : undefined;

      const fit = evaluateOpportunityFit(
        {
          title: opp.title,
          country: opp.country,
          eligibilityRules: opp.eligibilityRules as unknown as EligibilityRules,
          checklistItems: opp.checklistItems as unknown as ChecklistItem[],
        },
        {
          cgpa: profile?.cgpa ?? undefined,
          yearsOfExperience: profile?.yearsOfExperience ?? 0,
          ieltsScore: parsedIelts && !Number.isNaN(parsedIelts) ? parsedIelts : undefined,
          hasLanguageTest: Boolean(lang && lang.test !== 'NONE'),
        }
      );

      res.json({
        opportunity: {
          ...opp,
          deadline: opp.deadline?.toISOString() ?? null,
          lastVerifiedAt: opp.lastVerifiedAt.toISOString(),
        },
        fit,
        savedRoadmap: roadmap,
      });
    } catch (err) {
      if (isProd || err instanceof AppError) throw err;
      const opp = DEV_CURATED_OPPORTUNITIES.find((o) => o.id === id || o.slug === id);
      if (!opp) {
        throw new AppError(404, 'Opportunity not found.', 'OPPORTUNITY_NOT_FOUND');
      }
      const fit = evaluateOpportunityFit(opp, { hasLanguageTest: false });
      res.json({
        devFallback: true,
        opportunity: opp,
        fit,
        savedRoadmap: null,
      });
    }
  })
);

/**
 * POST /api/v1/opportunities/:id/qa — Grounded Opportunity Q&A (SRS Section 3.8).
 */
opportunitiesRouter.post(
  '/:id/qa',
  requireAuth,
  enforceQuota('ai', false),
  validateBody(OpportunityQaRequestSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const [opp, profile] = await Promise.all([
      prisma.opportunity.findFirst({ where: { OR: [{ id }, { slug: id }] } }),
      prisma.masterProfile.findUnique({ where: { userId: req.user!.id } }),
    ]);

    if (!opp) {
      throw new AppError(404, 'Opportunity not found.', 'OPPORTUNITY_NOT_FOUND');
    }

    const qa = await answerGroundedOpportunityQuestion({
      opportunity: {
        title: opp.title,
        country: opp.country,
        deadlineLabel: opp.deadlineLabel,
        officialSourceUrl: opp.officialSourceUrl,
        eligibilityRules: opp.eligibilityRules as unknown as EligibilityRules,
        checklistItems: opp.checklistItems as unknown as ChecklistItem[],
      },
      question: req.body.question,
      userContext: profile
        ? {
            cgpa: profile.cgpa,
            yearsOfExperience: profile.yearsOfExperience,
            languageTest: profile.languageTest,
          }
        : undefined,
    });

    res.json({
      ...qa,
      quota: res.locals.quota,
    });
  })
);
