import { z } from 'zod';

export const QuotaStatusSchema = z.object({
  planTier: z.enum(['FREE', 'PRO']),
  dateKey: z.string(),
  aiTailoringUsed: z.number().int().nonnegative(),
  aiTailoringLimit: z.number().int().positive(),
  urlExtractionsUsed: z.number().int().nonnegative(),
  urlExtractionsLimit: z.number().int().positive(),
  resetsAtIso: z.string(),
});
export type QuotaStatus = z.infer<typeof QuotaStatusSchema>;
