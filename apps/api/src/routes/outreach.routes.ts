import { Router } from 'express';
import { z } from 'zod';
import type { EmailDraft } from '@applyatlas/shared';
import { prisma } from '../lib/prisma.js';
import {
  buildGmailComposeUrl,
  buildMailtoUrl,
  sendWithEncryptedSmtp,
} from '../lib/mailer.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const outreachRouter = Router();

const SendOutreachSchema = z.object({
  applicationId: z.string().min(1),
  to: z.string().trim().email('Provide a valid recruiter email address'),
  subject: z.string().trim().min(3).max(200),
  body: z.string().trim().min(20).max(8000),
  mode: z.enum(['SMTP', 'MARK_SENT_EXTERNAL']).default('MARK_SENT_EXTERNAL'),
});

/**
 * GET /api/v1/outreach/kit/:applicationId — Copy-Ready Kit + Gmail Compose & mailto deep links.
 */
outreachRouter.get(
  '/kit/:applicationId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const applicationId = String(req.params.applicationId);
    const [application, user] = await Promise.all([
      prisma.application.findFirst({
        where: { id: applicationId, userId: req.user!.id },
        include: { job: true },
      }),
      prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { encryptedSmtpConfig: true },
      }),
    ]);

    if (!application) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    const draft = (application.emailDraft as unknown as EmailDraft | null) ?? {
      subject: `Application: ${application.job.title}`,
      body: `Hello ${application.job.company} team,\n\nI am writing to apply for the ${application.job.title} role.`,
      coverLetter: '',
      recipientEmail: application.job.recruiterEmail,
    };

    const recipient = draft.recipientEmail || application.job.recruiterEmail;
    res.json({
      hasSmtpConfigured: Boolean(user?.encryptedSmtpConfig),
      recipientEmail: recipient,
      subject: draft.subject,
      body: draft.body,
      coverLetter: draft.coverLetter,
      gmailComposeUrl: buildGmailComposeUrl({
        to: recipient,
        subject: draft.subject,
        body: draft.body,
      }),
      mailtoUrl: buildMailtoUrl({
        to: recipient,
        subject: draft.subject,
        body: draft.body,
      }),
      sentAt: application.sentAt?.toISOString() ?? null,
    });
  })
);

/**
 * POST /api/v1/outreach/send — Direct send via encrypted user SMTP or idempotent external-send logging.
 */
outreachRouter.post(
  '/send',
  requireAuth,
  validateBody(SendOutreachSchema),
  asyncHandler(async (req, res) => {
    const { applicationId, to, subject, body, mode } = req.body;
    const [application, user] = await Promise.all([
      prisma.application.findFirst({
        where: { id: applicationId, userId: req.user!.id },
      }),
      prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { encryptedSmtpConfig: true },
      }),
    ]);

    if (!application) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    let messageId: string | null = null;
    if (mode === 'SMTP') {
      if (!user?.encryptedSmtpConfig) {
        throw new AppError(
          400,
          'Configure your personal SMTP settings first, or use the Gmail Compose / Copy-Ready Kit.',
          'SMTP_NOT_CONFIGURED'
        );
      }
      const sent = await sendWithEncryptedSmtp({
        encryptedConfig: user.encryptedSmtpConfig,
        to,
        subject,
        body,
      });
      messageId = sent.messageId;
    }

    const updated = await prisma.application.update({
      where: { id: application.id },
      data: {
        stage: application.stage === 'SAVED' ? 'APPLIED' : application.stage,
        sentAt: new Date(),
        lastActivityAt: new Date(),
        followUpDate:
          application.followUpDate ?? new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
        emailDraft: {
          ...((application.emailDraft as Record<string, unknown>) ?? {}),
          recipientEmail: to,
          subject,
          body,
        },
      },
      include: { job: true },
    });

    res.json({
      ok: true,
      mode,
      messageId,
      application: updated,
    });
  })
);
