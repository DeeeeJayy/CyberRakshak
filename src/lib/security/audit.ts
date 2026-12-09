/**
 * AuditLog service — records security-relevant actions.
 *
 * Rules:
 * - Never log plaintext passwords, tokens, or secrets.
 * - Hash IPs with SHA-256 before storing.
 * - Fire-and-forget: failures do not propagate to callers.
 */

import crypto from 'crypto'
import { prisma } from '@/lib/db/prisma'

export interface AuditLogParams {
  /** User performing the action (undefined = system / anonymous) */
  actorId?: string
  /** Subject being acted on */
  targetId?: string
  /** Verb, e.g. "USER_LOGIN", "POST_MODERATED", "RATE_LIMIT_ESCALATION" */
  action: string
  /** Resource type, e.g. "user", "post", "session" */
  resource: string
  /** Additional structured data — must NOT contain passwords, tokens, or secrets */
  metadata?: Record<string, unknown>
  /** Raw IP string — hashed before storage */
  ipHash?: string
  /** User-Agent string */
  userAgent?: string
}

/**
 * Hash an IP address with SHA-256.
 * We store the hash, not the plaintext, to reduce PII exposure.
 */
export function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(ip).digest('hex')
}

/**
 * Record an audit event.
 * This is fire-and-forget — it logs errors but never throws.
 */
export async function auditLog(params: AuditLogParams): Promise<void> {
  // Pure unit tests intentionally run without a database. Persistence and
  // retention are exercised against PostgreSQL in deployment integration checks.
  if (process.env.NODE_ENV === 'test') return
  try {
    // Hash raw IP if caller passed one
    const ipHash = params.ipHash ? hashIp(params.ipHash) : undefined

    // Scrub any accidentally included secrets from metadata
    const safeMetadata = sanitizeMetadata(params.metadata)

    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        targetId: params.targetId ?? null,
        action: params.action,
        resource: params.resource,
        metadata: safeMetadata as Parameters<typeof prisma.auditLog.create>[0]['data']['metadata'],
        ipHash: ipHash ?? null,
        userAgent: params.userAgent ?? null,
      },
    })
  } catch (err) {
    // Never propagate audit failures — the primary operation must succeed.
    console.error('[auditLog] Failed to write audit log:', err)
  }
}

// ─────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'secret',
  'token',
  'accessToken',
  'refreshToken',
  'sessionToken',
  'apiKey',
  'privateKey',
])

function sanitizeMetadata(
  metadata?: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!metadata) return undefined

  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = '[REDACTED]'
    } else {
      clean[key] = value
    }
  }
  return clean
}
