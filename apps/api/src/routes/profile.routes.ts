import { Router } from 'express';
import { MasterProfileInputSchema } from '@applyatlas/shared';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const profileRouter = Router();

profileRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const profile = await prisma.masterProfile.findUnique({
      where: { userId: req.user!.id },
    });
    res.json({ profile });
  })
);

/**
 * Saves or updates the user's protected Master Profile.
 * Isolated application Tailored Snapshot Copies are NEVER modified when saving here,
 * and tailoring jobs NEVER mutates this record.
 */
profileRouter.put(
  '/',
  requireAuth,
  validateBody(MasterProfileInputSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    const existing = await prisma.masterProfile.findUnique({
      where: { userId: req.user!.id },
    });

    const profile = existing
      ? await prisma.masterProfile.update({
          where: { userId: req.user!.id },
          data: {
            headline: data.headline,
            summary: data.summary,
            city: data.city,
            yearsOfExperience: data.yearsOfExperience,
            cgpa: data.cgpa ?? null,
            skills: data.skills,
            education: data.education,
            experience: data.experience,
            projects: data.projects,
            links: data.links,
            targetCountries: data.targetCountries,
            languageTest: data.languageTest,
            version: { increment: 1 },
          },
        })
      : await prisma.masterProfile.create({
          data: {
            userId: req.user!.id,
            headline: data.headline,
            summary: data.summary,
            city: data.city,
            yearsOfExperience: data.yearsOfExperience,
            cgpa: data.cgpa ?? null,
            skills: data.skills,
            education: data.education,
            experience: data.experience,
            projects: data.projects,
            links: data.links,
            targetCountries: data.targetCountries,
            languageTest: data.languageTest,
          },
        });

    res.json({ profile });
  })
);
