import { Router } from 'express';
import {
  CreateApplicationSchema,
  ResolveDiffSchema,
  TailorRequestSchema,
  UpdateApplicationSchema,
  type DiffItem,
  type MasterProfileInput,
} from '@applyatlas/shared';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { enforceQuota } from '../middleware/quota.js';
import { validateBody } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { computeMatchScores } from '../services/matching.service.js';
import {
  applyDiffsToSnapshot,
  generateTailoredApplicationMaterials,
} from '../services/tailoring.service.js';

export const applicationsRouter = Router();

function extractProfileInput(profile: {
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
 * GET /api/v1/applications — List all user applications for the Kanban CRM board.
 */
applicationsRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const applications = await prisma.application.findMany({
      where: { userId: req.user!.id },
      include: { job: true },
      orderBy: [{ updatedAt: 'desc' }],
    });

    res.json({
      applications: applications.map((a) => ({
        ...a,
        sentAt: a.sentAt?.toISOString() ?? null,
        lastActivityAt: a.lastActivityAt.toISOString(),
        followUpDate: a.followUpDate?.toISOString() ?? null,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
        job: {
          ...a.job,
          postedAt: a.job.postedAt.toISOString(),
          createdAt: a.job.createdAt.toISOString(),
        },
      })),
    });
  })
);

/**
 * POST /api/v1/applications — Idempotently create an application with an ISOLATED snapshot copy of Master Profile.
 */
applicationsRouter.post(
  '/',
  requireAuth,
  validateBody(CreateApplicationSchema),
  asyncHandler(async (req, res) => {
    const { jobId, stage, notes } = req.body;

    const [job, masterProfile] = await Promise.all([
      prisma.job.findUnique({ where: { id: jobId } }),
      prisma.masterProfile.findUnique({ where: { userId: req.user!.id } }),
    ]);

    if (!job) {
      throw new AppError(404, 'Job not found.', 'JOB_NOT_FOUND');
    }
    if (!masterProfile) {
      throw new AppError(
        400,
        'Save your Master Profile before creating a tailored application.',
        'MASTER_PROFILE_REQUIRED'
      );
    }

    const existing = await prisma.application.findUnique({
      where: { userId_jobId: { userId: req.user!.id, jobId } },
      include: { job: true },
    });

    if (existing) {
      res.status(200).json({ application: existing, created: false });
      return;
    }

    const snapshotCopy = extractProfileInput(masterProfile);
    const matchScores = computeMatchScores({
      profile: snapshotCopy,
      job: {
        title: job.title,
        stack: job.stack,
        city: job.city,
        rawJD: job.rawJD,
        realismBadge: job.realismBadge,
      },
    });

    const followUpDate =
      stage === 'APPLIED' ? new Date(Date.now() + 6 * 24 * 60 * 60 * 1000) : null;

    const application = await prisma.application.create({
      data: {
        userId: req.user!.id,
        jobId,
        stage,
        notes: notes ?? '',
        tailoredSnapshotCopy: JSON.parse(JSON.stringify(snapshotCopy)),
        matchScores: JSON.parse(JSON.stringify(matchScores)),
        diffHistory: [],
        thingsToConsider: [],
        followUpDate,
      },
      include: { job: true },
    });

    res.status(201).json({ application, created: true });
  })
);

/**
 * GET /api/v1/applications/:id — Fetch a single application workspace + current Master Profile version metadata.
 */
applicationsRouter.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const [application, masterProfile] = await Promise.all([
      prisma.application.findFirst({
        where: { id, userId: req.user!.id },
        include: { job: true },
      }),
      prisma.masterProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true, version: true, updatedAt: true },
      }),
    ]);

    if (!application) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    res.json({
      application,
      masterProfileMeta: masterProfile,
    });
  })
);

/**
 * PATCH /api/v1/applications/:id — Move Kanban stage, set follow-up date, or edit notes/email draft.
 */
applicationsRouter.patch(
  '/:id',
  requireAuth,
  validateBody(UpdateApplicationSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.application.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    const { stage, notes, followUpDate, emailDraft } = req.body;
    let resolvedFollowUp: Date | null | undefined =
      followUpDate === undefined ? undefined : followUpDate ? new Date(followUpDate) : null;

    // Auto-schedule 6-day follow-up reminder when moved into APPLIED (SRS Section 3.7)
    if (stage === 'APPLIED' && existing.stage !== 'APPLIED' && resolvedFollowUp === undefined) {
      resolvedFollowUp = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000);
    }
    if (stage === 'OFFER' || stage === 'REJECTED') {
      resolvedFollowUp = null;
    }

    const updated = await prisma.application.update({
      where: { id: existing.id },
      data: {
        ...(stage ? { stage } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(resolvedFollowUp !== undefined ? { followUpDate: resolvedFollowUp } : {}),
        ...(emailDraft !== undefined ? { emailDraft } : {}),
        lastActivityAt: new Date(),
      },
      include: { job: true },
    });

    res.json({ application: updated });
  })
);

/**
 * POST /api/v1/applications/:id/tailor — Generate Before/After Diffs, Honest Things to Consider, and Email Draft
 * inside the isolated snapshot copy WITHOUT mutating the user's Master Profile.
 */
applicationsRouter.post(
  '/:id/tailor',
  requireAuth,
  enforceQuota('ai', false),
  validateBody(TailorRequestSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const [application, masterProfile] = await Promise.all([
      prisma.application.findFirst({
        where: { id, userId: req.user!.id },
        include: { job: true },
      }),
      prisma.masterProfile.findUnique({ where: { userId: req.user!.id } }),
    ]);

    if (!application) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }
    if (!masterProfile) {
      throw new AppError(400, 'Master Profile is required before tailoring.', 'MASTER_PROFILE_REQUIRED');
    }

    const profileInput = extractProfileInput(masterProfile);
    const matchScores = computeMatchScores({
      profile: profileInput,
      job: {
        title: application.job.title,
        stack: application.job.stack,
        city: application.job.city,
        rawJD: application.job.rawJD,
        realismBadge: application.job.realismBadge,
      },
    });

    const tailored = await generateTailoredApplicationMaterials({
      profile: profileInput,
      jobTitle: application.job.title,
      company: application.job.company,
      rawJD: application.job.rawJD,
      recruiterEmail: application.job.recruiterEmail,
      realismBadge: application.job.realismBadge,
      matchScores,
      tone: req.body.tone,
      focusNote: req.body.focusNote,
      simulateRateLimit: req.body.simulateRateLimit,
    });

    const updated = await prisma.application.update({
      where: { id: application.id },
      data: {
        tailoredSnapshotCopy: JSON.parse(JSON.stringify(tailored.tailoredSnapshotCopy)),
        diffHistory: JSON.parse(JSON.stringify(tailored.diffHistory)),
        thingsToConsider: JSON.parse(JSON.stringify(tailored.thingsToConsider)),
        emailDraft: JSON.parse(JSON.stringify(tailored.emailDraft)),
        matchScores: JSON.parse(JSON.stringify(matchScores)),
        aiProviderUsed: tailored.aiProviderUsed,
        lastActivityAt: new Date(),
      },
      include: { job: true },
    });

    res.json({
      application: updated,
      aiProviderUsed: tailored.aiProviderUsed,
      failoverTrail: tailored.failoverTrail,
      notice: tailored.notice ?? null,
      quota: res.locals.quota,
    });
  })
);

/**
 * PATCH /api/v1/applications/:id/diffs — Accept or Reject an individual diff line.
 * Recomputes the isolated tailoredSnapshotCopy from MasterProfile + accepted diffs.
 * NEVER touches MasterProfile.
 */
applicationsRouter.patch(
  '/:id/diffs',
  requireAuth,
  validateBody(ResolveDiffSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const { diffId, status } = req.body;

    const [application, masterProfile] = await Promise.all([
      prisma.application.findFirst({ where: { id, userId: req.user!.id } }),
      prisma.masterProfile.findUnique({ where: { userId: req.user!.id } }),
    ]);

    if (!application || !masterProfile) {
      throw new AppError(404, 'Application or Master Profile not found.', 'NOT_FOUND');
    }

    const diffs = (application.diffHistory as unknown as DiffItem[]) ?? [];
    const targetIdx = diffs.findIndex((d) => d.id === diffId);
    if (targetIdx === -1) {
      throw new AppError(404, 'Diff item not found.', 'DIFF_NOT_FOUND');
    }

    const nextDiffs = diffs.map((d) => (d.id === diffId ? { ...d, status } : d));
    const baseProfile = extractProfileInput(masterProfile);
    const recomputedSnapshot = applyDiffsToSnapshot(baseProfile, nextDiffs);

    const updated = await prisma.application.update({
      where: { id: application.id },
      data: {
        diffHistory: JSON.parse(JSON.stringify(nextDiffs)),
        tailoredSnapshotCopy: JSON.parse(JSON.stringify(recomputedSnapshot)),
        lastActivityAt: new Date(),
      },
      include: { job: true },
    });

    res.json({ application: updated });
  })
);

applicationsRouter.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const deleted = await prisma.application.deleteMany({
      where: { id, userId: req.user!.id },
    });
    if (deleted.count === 0) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }
    res.json({ ok: true });
  })
);
