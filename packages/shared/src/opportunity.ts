import { z } from 'zod';

export const OpportunityTrackSchema = z.enum(['STUDY', 'SCHOLARSHIP', 'WORK_VISA']);
export type OpportunityTrack = z.infer<typeof OpportunityTrackSchema>;

export const ChecklistItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.enum(['ACADEMIC', 'ATTESTATION', 'LANGUAGE', 'FINANCIAL', 'VISA', 'APPLICATION']),
  estimatedCostUsd: z.number().nonnegative().optional(),
  notes: z.string(),
  required: z.boolean().default(true),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const EligibilityRulesSchema = z.object({
  minCgpa: z.number().min(0).max(4.0).optional(),
  minYearsExperience: z.number().min(0).optional(),
  requiredLanguageTests: z.array(z.string()),
  minIeltsScore: z.number().min(0).max(9).optional(),
  requiresDegreeAttestation: z.boolean().default(true),
  estimatedBlockedAccountOrFundsUsd: z.number().nonnegative().optional(),
  fundingCoverage: z.string(),
  keyNotes: z.array(z.string()),
});
export type EligibilityRules = z.infer<typeof EligibilityRulesSchema>;

export const RoadmapMatchRequestSchema = z.object({
  country: z.string().trim().min(2).max(60),
  trackType: OpportunityTrackSchema.optional(),
  cgpa: z.coerce.number().min(0).max(4.0).optional(),
  yearsOfExperience: z.coerce.number().min(0).max(20).optional(),
  ieltsScore: z.coerce.number().min(0).max(9).optional(),
  hasLanguageTest: z.boolean().default(false),
});
export type RoadmapMatchRequest = z.infer<typeof RoadmapMatchRequestSchema>;

export const SaveRoadmapSchema = z.object({
  opportunityId: z.string().min(1),
  completedChecklistIds: z.array(z.string()).default([]),
  savedNotes: z.string().max(4000).default(''),
  reminderEnabled: z.boolean().default(true),
});
export type SaveRoadmapInput = z.infer<typeof SaveRoadmapSchema>;

export const OpportunityQaRequestSchema = z.object({
  question: z.string().trim().min(4, 'Ask a specific eligibility question').max(600),
});
export type OpportunityQaRequest = z.infer<typeof OpportunityQaRequestSchema>;
