import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_URL: z.string().url().default('http://localhost:3000'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://applyatlas:applyatlas_dev_password@localhost:5432/applyatlas?schema=public'),
  REDIS_URL: z.string().optional().default(''),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32)
    .default('dev-only-applyatlas-access-secret-change-in-production-64chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32)
    .default('dev-only-applyatlas-refresh-secret-change-in-production-64chars'),
  ENCRYPTION_KEY_HEX: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'ENCRYPTION_KEY_HEX must be 64 hex characters (32 bytes)')
    .default('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z
    .string()
    .optional()
    .default('http://localhost:4000/api/v1/auth/google/callback'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
  GROQ_API_KEY: z.string().optional().default(''),
  GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),
  OPENROUTER_API_KEY: z.string().optional().default(''),
  OPENROUTER_MODEL: z.string().default('meta-llama/llama-3.3-70b-instruct:free'),
  SIMULATE_PRIMARY_AI_RATE_LIMIT: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  FREE_DAILY_AI_LIMIT: z.coerce.number().int().positive().default(15),
  FREE_DAILY_EXTRACT_LIMIT: z.coerce.number().int().positive().default(20),
  PRO_DAILY_AI_LIMIT: z.coerce.number().int().positive().default(200),
  PRO_DAILY_EXTRACT_LIMIT: z.coerce.number().int().positive().default(300),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
