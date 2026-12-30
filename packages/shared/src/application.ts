import { z } from 'zod';
import { MasterProfileInputSchema } from './profile.js';

export const ApplicationStageSchema = z.enum([
  'SAVED',
  'APPLIED',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
]);
export type ApplicationStage = z.infer<typeof ApplicationStageSchema>;

export const DiffStatusSchema = z.enum(['PENDING', 'ACCEPTED', 'REJECTED']);
export type DiffStatus = z.infer<typeof DiffStatusSchema>;

export const DiffItemSchema = z.object({
  id: z.string(),
  targetType: z.enum(['SUMMARY', 'EXPERIENCE_BULLET', 'PROJECT_BULLET', 'EMAIL']),
  sectionLabel: z.string(),
  entryId: z.string().optional(),
  bulletIndex: z.number().int().nonnegative().optional(),
  before: z.string(),
  after: z.string(),
  reason: z.string(),
  status: DiffStatusSchema.default('PENDING'),
});
export type DiffItem = z.infer<typeof DiffItemSchema>;

export const ThingsToConsiderItemSchema = z.object({
  requirement: z.string(),
  severity: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  explanation: z.string(),
});
export type ThingsToConsiderItem = z.infer<typeof ThingsToConsiderItemSchema>;

export const EmailDraftSchema = z.object({
  subject: z.string(),
  body: z.string(),
  coverLetter: z.string(),
  recipientEmail: z.string().nullable(),
});
export type EmailDraft = z.infer<typeof EmailDraftSchema>;

export const CreateApplicationSchema = z.object({
  jobId: z.string().min(1),
  stage: ApplicationStageSchema.default('SAVED'),
  notes: z.string().max(4000).optional(),
});
export type CreateApplicationInput = z.infer<typeof CreateApplicationSchema>;

export const UpdateApplicationSchema = z.object({
  stage: ApplicationStageSchema.optional(),
  notes: z.string().max(4000).optional(),
  followUpDate: z.string().datetime().nullable().optional(),
  emailDraft: EmailDraftSchema.optional(),
});
export type UpdateApplicationInput = z.infer<typeof UpdateApplicationSchema>;

export const ResolveDiffSchema = z.object({
  diffId: z.string().min(1),
  status: z.enum(['ACCEPTED', 'REJECTED', 'PENDING']),
});
export type ResolveDiffInput = z.infer<typeof ResolveDiffSchema>;

export const TailorRequestSchema = z.object({
  tone: z.enum(['CONCISE', 'TECHNICAL', 'WARM']).default('CONCISE'),
  focusNote: z.string().trim().max(300).optional(),
  simulateRateLimit: z.boolean().optional(),
});
export type TailorRequestInput = z.infer<typeof TailorRequestSchema>;

export const TailoredSnapshotSchema = MasterProfileInputSchema;
export type TailoredSnapshot = z.infer<typeof TailoredSnapshotSchema>;
