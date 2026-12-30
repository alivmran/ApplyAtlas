import cron from 'node-cron';
import { prisma } from '../lib/prisma.js';

/**
 * Generates in-app reminders for:
 * 1. Applications inactive for 5-7+ days or past followUpDate (SRS Section 3.7).
 * 2. Saved roadmaps with approaching deadlines within 30 days (SRS Section 3.8).
 */
export async function runReminderSweep(): Promise<{
  followUpNotifications: number;
  deadlineNotifications: number;
}> {
  const now = new Date();
  const sixDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const inThirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  let followUpNotifications = 0;
  let deadlineNotifications = 0;

  // 1. Follow-up reminders for active applications
  const dueApps = await prisma.application.findMany({
    where: {
      stage: { in: ['APPLIED', 'INTERVIEW'] },
      OR: [
        { followUpDate: { lte: now } },
        { lastActivityAt: { lte: sixDaysAgo } },
      ],
    },
    include: { job: { select: { title: true, company: true } } },
    take: 100,
  });

  for (const app of dueApps) {
    const actionUrl = `/applications/${app.id}`;
    const recent = await prisma.notification.findFirst({
      where: {
        userId: app.userId,
        type: 'FOLLOW_UP_DUE',
        actionUrl,
        createdAt: { gte: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
      },
    });
    if (!recent) {
      await prisma.notification.create({
        data: {
          userId: app.userId,
          type: 'FOLLOW_UP_DUE',
          title: `Follow up with ${app.job.company}`,
          message: `Your ${app.job.title} application has been in ${app.stage} with no activity for 5+ days. Send a concise follow-up note.`,
          actionUrl,
        },
      });
      followUpNotifications++;
    }
  }

  // 2. Approaching opportunity deadline alerts
  const dueRoadmaps = await prisma.userRoadmap.findMany({
    where: {
      reminderEnabled: true,
      opportunity: {
        deadline: { gte: now, lte: inThirtyDays },
      },
    },
    include: {
      opportunity: { select: { id: true, title: true, country: true, deadline: true } },
    },
    take: 100,
  });

  for (const rm of dueRoadmaps) {
    const actionUrl = `/opportunities/${rm.opportunity.id}`;
    const recent = await prisma.notification.findFirst({
      where: {
        userId: rm.userId,
        type: 'DEADLINE_ALERT',
        actionUrl,
        createdAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
      },
    });
    if (!recent && rm.opportunity.deadline) {
      const daysLeft = Math.max(
        1,
        Math.ceil((rm.opportunity.deadline.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
      );
      await prisma.notification.create({
        data: {
          userId: rm.userId,
          type: 'DEADLINE_ALERT',
          title: `${rm.opportunity.country} cutoff in ${daysLeft} days`,
          message: `${rm.opportunity.title} closes soon. Check remaining attestation and language items on your checklist.`,
          actionUrl,
        },
      });
      deadlineNotifications++;
    }
  }

  return { followUpNotifications, deadlineNotifications };
}

export function startReminderScheduler(): void {
  // Run every 6 hours in background
  cron.schedule('0 */6 * * *', () => {
    runReminderSweep().catch((err) => {
      console.error('[ReminderSweep] Failed:', err);
    });
  });
}
