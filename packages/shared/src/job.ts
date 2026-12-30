import { z } from 'zod';

export const RealismBadgeSchema = z.enum([
  'LOCAL_PK',
  'REMOTE_GLOBAL',
  'SPONSOR_FRIENDLY',
  'WORK_PERMIT_REQUIRED',
  'UNCLEAR',
]);
export type RealismBadge = z.infer<typeof RealismBadgeSchema>;

export const IngestionMethodSchema = z.enum(['FEED', 'LINK_DROP', 'MANUAL_PASTE', 'EXTENSION']);
export type IngestionMethod = z.infer<typeof IngestionMethodSchema>;

export const MatchScoresSchema = z.object({
  skillsAndStack: z.number().min(0).max(100),
  responsibilitiesAlignment: z.number().min(0).max(100),
  experienceAndLocationFit: z.number().min(0).max(100),
  overall: z.number().min(0).max(100),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  rationale: z.string(),
});
export type MatchScores = z.infer<typeof MatchScoresSchema>;

export const LinkDropRequestSchema = z.object({
  url: z.string().trim().url('Enter a valid http(s) job post URL').max(2048).optional(),
  rawText: z.string().trim().min(40, 'Paste at least 40 characters of the job description').max(40000).optional(),
  title: z.string().trim().max(160).optional(),
  company: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  recruiterEmail: z.string().trim().email().optional().or(z.literal('')),
  ingestionMethod: IngestionMethodSchema.default('LINK_DROP'),
}).refine((d) => Boolean(d.url || d.rawText), {
  message: 'Provide either a job URL or pasted job description text',
});
export type LinkDropRequest = z.infer<typeof LinkDropRequestSchema>;

export const JobFilterQuerySchema = z.object({
  stack: z.string().trim().optional(),
  city: z.string().trim().optional(),
  badge: RealismBadgeSchema.optional(),
  freshnessDays: z.coerce.number().int().min(1).max(90).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
export type JobFilterQuery = z.infer<typeof JobFilterQuerySchema>;

export const JobDTO = z.object({
  id: z.string(),
  sourceUrl: z.string().nullable(),
  ingestionMethod: IngestionMethodSchema,
  title: z.string(),
  company: z.string(),
  stack: z.array(z.string()),
  city: z.string(),
  workMode: z.string(),
  recruiterEmail: z.string().nullable(),
  rawJD: z.string(),
  realismBadge: RealismBadgeSchema,
  realismReason: z.string(),
  matchScores: MatchScoresSchema.nullable(),
  isCurated: z.boolean(),
  postedAt: z.string(),
  createdAt: z.string(),
});
export type Job = z.infer<typeof JobDTO>;
