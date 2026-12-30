import { z } from 'zod';

export const PlanTierSchema = z.enum(['FREE', 'PRO']);
export type PlanTier = z.infer<typeof PlanTierSchema>;

export const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128)
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[a-z]/, 'Include at least one lowercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const SmtpConfigSchema = z.object({
  host: z.string().trim().min(3).max(120),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean().default(true),
  user: z.string().trim().email('SMTP username must be an email address'),
  password: z.string().min(4, 'SMTP password / App Password is required').max(256),
  fromName: z.string().trim().min(1).max(80).optional(),
});
export type SmtpConfigInput = z.infer<typeof SmtpConfigSchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  planTier: PlanTierSchema,
  hasSmtpConfigured: z.boolean(),
  createdAt: z.string(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;
