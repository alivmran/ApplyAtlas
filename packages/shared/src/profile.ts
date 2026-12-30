import { z } from 'zod';

export const EducationEntrySchema = z.object({
  id: z.string().min(1),
  institution: z.string().trim().min(2).max(140),
  degree: z.string().trim().min(2).max(140),
  field: z.string().trim().min(2).max(100),
  startYear: z.coerce.number().int().min(1990).max(2035),
  endYear: z.coerce.number().int().min(1990).max(2035).nullable().optional(),
  cgpa: z.coerce.number().min(0).max(4.0).nullable().optional(),
  highlights: z.array(z.string().trim().min(1).max(260)).max(6).default([]),
});

export const ExperienceEntrySchema = z.object({
  id: z.string().min(1),
  company: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
  location: z.string().trim().max(100).default('Pakistan'),
  startDate: z.string().trim().min(3).max(40),
  endDate: z.string().trim().max(40).default('Present'),
  bullets: z.array(z.string().trim().min(3).max(320)).min(1).max(8),
});

export const ProjectEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  techStack: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  url: z.string().trim().url().or(z.literal('')).optional(),
  summary: z.string().trim().min(5).max(320),
  bullets: z.array(z.string().trim().min(3).max(320)).min(1).max(6),
});

export const ProfileLinksSchema = z.object({
  github: z.string().trim().url().or(z.literal('')).optional(),
  linkedin: z.string().trim().url().or(z.literal('')).optional(),
  portfolio: z.string().trim().url().or(z.literal('')).optional(),
});

export const LanguageTestSchema = z.object({
  test: z.enum(['NONE', 'IELTS', 'TOEFL', 'DUOLINGO', 'PTE', 'TESTDAF']),
  score: z.string().trim().max(20).optional(),
  plannedDate: z.string().trim().max(30).optional(),
});

export const MasterProfileInputSchema = z.object({
  headline: z.string().trim().min(3).max(140),
  summary: z.string().trim().min(10).max(1200),
  city: z.string().trim().min(2).max(80).default('Lahore'),
  yearsOfExperience: z.coerce.number().min(0).max(30).default(0),
  cgpa: z.coerce.number().min(0).max(4.0).nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(50)).min(1).max(60),
  education: z.array(EducationEntrySchema).max(6).default([]),
  experience: z.array(ExperienceEntrySchema).max(12).default([]),
  projects: z.array(ProjectEntrySchema).max(12).default([]),
  links: ProfileLinksSchema.default({}),
  targetCountries: z.array(z.string().trim().min(2).max(60)).max(10).default(['Germany', 'United Kingdom']),
  languageTest: LanguageTestSchema.default({ test: 'NONE' }),
});

export type EducationEntry = z.infer<typeof EducationEntrySchema>;
export type ExperienceEntry = z.infer<typeof ExperienceEntrySchema>;
export type ProjectEntry = z.infer<typeof ProjectEntrySchema>;
export type MasterProfileInput = z.infer<typeof MasterProfileInputSchema>;
export type MasterProfileDTO = MasterProfileInput & {
  id: string;
  userId: string;
  version: number;
  updatedAt: string;
};
