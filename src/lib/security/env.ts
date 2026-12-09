/**
 * Environment validation — validates all required env vars at startup.
 * Called by instrumentation.ts so invalid configuration fails before startup.
 *
 * Uses Zod v4 for schema validation and type inference.
 */

import * as z from 'zod'

const envSchema = z.object({
  // ── Required ──────────────────────────────────────────────────────────
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters').optional(),
  NEXTAUTH_SECRET: z.string().min(32, 'NEXTAUTH_SECRET must be at least 32 characters').optional(),
  AUTH_URL: z.url({ message: 'AUTH_URL must be a valid URL' }).optional(),
  NEXTAUTH_URL: z.url({ message: 'NEXTAUTH_URL must be a valid URL' }).optional(),
  AUTH_TRUST_HOST: z.enum(['true', 'false']).optional().default('false'),
  TRUSTED_ORIGIN: z.union([z.url(), z.literal('')]).optional().default(''),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),

  // ── Optional with defaults ─────────────────────────────────────────────
  RESEND_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default(''),
  SUPPORT_EMAIL: z.union([z.email(), z.literal('')]).optional().default(''),
  UPSTASH_REDIS_REST_URL: z.union([z.url().startsWith('https://'), z.literal('')]).optional().default(''),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(''),
  RATE_LIMIT_REQUIRE_SHARED_STORE: z.enum(['true', 'false']).optional().default('false'),
  ADMIN_EMAIL: z.union([z.email({ message: 'ADMIN_EMAIL must be a valid email' }), z.literal('')]).optional().default(''),
  ADMIN_BOOTSTRAP_SECRET: z.string().optional().default(''),
  DAILY_ACTION_LIMIT: z.coerce.number().int().min(1).max(100).optional().default(10),
  MAX_POSTS_PER_DAY: z.coerce.number().int().min(1).max(20).optional().default(5),
  RATE_LIMIT_LOGIN_IP: z.coerce.number().int().min(1).max(1000).optional().default(50),
  RATE_LIMIT_LOGIN_USER: z.coerce.number().int().min(1).max(1000).optional().default(10),
  RATE_LIMIT_SIGNUP: z.coerce.number().int().min(1).max(1000).optional().default(20),
  RATE_LIMIT_PASSWORD_RESET: z.coerce.number().int().min(1).max(1000).optional().default(3),
  RATE_LIMIT_PASSWORD_RESET_IP: z.coerce.number().int().min(1).max(10000).optional().default(20),
  RATE_LIMIT_REACTION: z.coerce.number().int().min(1).max(10000).optional().default(30),
  RATE_LIMIT_API: z.coerce.number().int().min(1).max(100000).optional().default(100),
  DEFAULT_LOCALE: z.enum(['en', 'hi']).optional().default('en'),
  SUPPORTED_LOCALES: z.string().regex(/^(en|hi)(,(en|hi))*$/).optional().default('en,hi'),
  DATA_REGION: z.string().min(2).max(64).optional().default('unspecified'),

  // ── Runtime env ───────────────────────────────────────────────────────
  NODE_ENV: z.enum(['development', 'test', 'production']).optional().default('development'),
}).superRefine((value, ctx) => {
  if (!value.AUTH_SECRET && !value.NEXTAUTH_SECRET) {
    ctx.addIssue({ code: 'custom', path: ['AUTH_SECRET'], message: 'AUTH_SECRET is required' })
  }
  if (!value.AUTH_URL && !value.NEXTAUTH_URL) {
    ctx.addIssue({ code: 'custom', path: ['AUTH_URL'], message: 'AUTH_URL is required' })
  }
  if (Boolean(value.GOOGLE_CLIENT_ID) !== Boolean(value.GOOGLE_CLIENT_SECRET)) {
    ctx.addIssue({ code: 'custom', path: ['GOOGLE_CLIENT_ID'], message: 'Set both Google OAuth credentials, or leave both empty.' })
  }
  if (value.RESEND_API_KEY && !value.EMAIL_FROM) {
    ctx.addIssue({ code: 'custom', path: ['EMAIL_FROM'], message: 'EMAIL_FROM is required when RESEND_API_KEY is set.' })
  }
  if (Boolean(value.UPSTASH_REDIS_REST_URL) !== Boolean(value.UPSTASH_REDIS_REST_TOKEN)) {
    ctx.addIssue({ code: 'custom', path: ['UPSTASH_REDIS_REST_URL'], message: 'Set both Upstash Redis REST values, or leave both empty.' })
  }
  if (value.RATE_LIMIT_REQUIRE_SHARED_STORE === 'true' && !value.UPSTASH_REDIS_REST_URL) {
    ctx.addIssue({ code: 'custom', path: ['RATE_LIMIT_REQUIRE_SHARED_STORE'], message: 'A shared Upstash Redis store is required when RATE_LIMIT_REQUIRE_SHARED_STORE=true.' })
  }
})

export type Env = z.infer<typeof envSchema>

function validateEnv(): Env {
  const result = envSchema.safeParse(process.env)

  if (!result.success) {
    const formatted = z.prettifyError(result.error)
    throw new Error(
      `[CyberRakshak] Invalid environment configuration.\n\n${formatted}\n\nCheck your .env file against .env.example.`
    )
  }

  return result.data
}

// Singleton — validated once and frozen so callers cannot mutate it.
let _env: Env | null = null

export function getEnv(): Env {
  if (!_env) {
    _env = Object.freeze(validateEnv())
  }
  return _env
}

/**
 * Typed `env` export — server-side only.
 * Import this in server components and Route Handlers.
 * Never import into client bundles.
 */
export const env: Env = new Proxy({} as Env, {
  get(_, prop: string) {
    return getEnv()[prop as keyof Env]
  },
})
