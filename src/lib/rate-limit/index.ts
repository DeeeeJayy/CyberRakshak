/**
 * Sliding-window counter rate limiter with abstracted store interface.
 *
 * Uses a weighted previous-window + current-window counter to eliminate
 * 2x boundary-burst bypasses while keeping O(1) memory per key.
 *
 * The store interface is designed for a Redis swap:
 * `MemoryStore` handles single-instance deployments and `UpstashStore`
 * executes the same sliding-window counter atomically via a Lua script.
 *
 * CGNAT note: Do NOT block on IP alone in high-density scenarios
 * (shared mobile carrier NATs, university networks, etc.) where many
 * legitimate users share a single IP. Always combine IP signals with
 * user-level signals and other behavioural heuristics.
 *
 * Escalation: if a key hits the limit 3 times within the window,
 * a RATE_LIMIT_ESCALATION audit event is emitted.
 */

import { auditLog } from '@/lib/security/audit'
import { env } from '@/lib/security/env'

// ─────────────────────────────────────────────
// Store interface — swap for Redis in production
// ─────────────────────────────────────────────

export interface RateLimitEntry {
  count: number
  resetAt: number      // Unix ms timestamp when the window resets
  escalations: number  // how many times this key has exhausted the window
  prevCount?: number
  windowStart?: number
}

export interface RateLimitStore {
  get(key: string): Promise<RateLimitEntry | null>
  set(key: string, value: RateLimitEntry): Promise<void>
  increment(key: string): Promise<number>
  consume?(key: string, config: RateLimitConfig): Promise<{ result: RateLimitResult; escalations: number }>
}

/**
 * Compute the weighted request count under a sliding-window counter:
 * `prevCount * ((windowMs - elapsedInCurrentWindow) / windowMs) + currCount`
 */
export function computeSlidingWindowCount(
  prevCount: number,
  currCount: number,
  elapsedInCurrentWindow: number,
  windowMs: number
): number {
  const safeWindowMs = Math.max(1, windowMs)
  const clampedElapsed = Math.max(0, Math.min(safeWindowMs, elapsedInCurrentWindow))
  return (prevCount * (safeWindowMs - clampedElapsed)) / safeWindowMs + currCount
}

// ─────────────────────────────────────────────
// In-memory store implementation
// ─────────────────────────────────────────────

interface MemoryBucket {
  currCount: number
  prevCount: number
  windowIndex: number
  windowMs: number
  windowStart: number
  resetAt: number
  escalations: number
  expiresAt: number
}

export class MemoryStore implements RateLimitStore {
  private readonly buckets = new Map<string, MemoryBucket>()
  private writes = 0
  private readonly maxEntries = 50_000

  constructor(private readonly now: () => number = Date.now) {}

  private sweepAndBound(now: number): void {
    // Expired one-off keys may never be read again. Sweep periodically and
    // enforce a hard bound so attacker-controlled keys cannot grow memory forever.
    if (++this.writes % 256 === 0 || this.buckets.size >= this.maxEntries) {
      for (const [storedKey, bucket] of this.buckets) {
        if (bucket.expiresAt < now) this.buckets.delete(storedKey)
      }
      while (this.buckets.size >= this.maxEntries) {
        const oldest = this.buckets.keys().next().value
        if (oldest === undefined) break
        this.buckets.delete(oldest)
      }
    }
  }

  async get(key: string): Promise<RateLimitEntry | null> {
    const bucket = this.buckets.get(key)
    if (!bucket) return null
    const now = this.now()
    if (now > bucket.expiresAt) {
      this.buckets.delete(key)
      return null
    }
    if (now > bucket.resetAt) return null
    return {
      count: bucket.currCount,
      resetAt: bucket.resetAt,
      escalations: bucket.escalations,
      prevCount: bucket.prevCount,
      windowStart: bucket.windowStart,
    }
  }

  async set(key: string, value: RateLimitEntry): Promise<void> {
    const now = this.now()
    this.sweepAndBound(now)
    const windowStart = value.windowStart ?? now
    const windowMs = Math.max(1, value.resetAt - windowStart)
    const windowIndex = Math.floor(windowStart / windowMs)
    this.buckets.set(key, {
      currCount: value.count,
      prevCount: value.prevCount ?? 0,
      windowIndex,
      windowMs,
      windowStart,
      resetAt: value.resetAt,
      escalations: value.escalations,
      expiresAt: value.resetAt + windowMs,
    })
  }

  async increment(key: string): Promise<number> {
    const bucket = this.buckets.get(key)
    if (!bucket || this.now() > bucket.resetAt) {
      return 1
    }
    bucket.currCount += 1
    return bucket.currCount
  }

  async consume(
    key: string,
    config: RateLimitConfig
  ): Promise<{ result: RateLimitResult; escalations: number }> {
    const now = this.now()
    const windowMs = Math.max(1, config.windowMs)
    const windowIndex = Math.floor(now / windowMs)
    const windowStart = windowIndex * windowMs
    const resetAt = windowStart + windowMs
    const elapsedInCurrentWindow = Math.max(0, Math.min(windowMs, now - windowStart))

    const existing = this.buckets.get(key)
    let prevCount = 0
    let currCount = 0
    let escalations = 0

    if (
      existing &&
      existing.windowMs === windowMs &&
      windowIndex >= existing.windowIndex &&
      windowIndex <= existing.windowIndex + 1
    ) {
      if (windowIndex === existing.windowIndex + 1) {
        prevCount = existing.currCount
      } else {
        prevCount = existing.prevCount
        currCount = existing.currCount
        escalations = existing.escalations
      }
    }

    const weightedBefore = computeSlidingWindowCount(
      prevCount,
      currCount,
      elapsedInCurrentWindow,
      windowMs
    )

    this.sweepAndBound(now)

    if (weightedBefore + 1 > config.limit) {
      escalations += 1
      this.buckets.set(key, {
        currCount,
        prevCount,
        windowIndex,
        windowMs,
        windowStart,
        resetAt,
        escalations,
        expiresAt: resetAt + windowMs,
      })
      return {
        result: { allowed: false, remaining: 0, resetAt },
        escalations,
      }
    }

    currCount += 1
    this.buckets.set(key, {
      currCount,
      prevCount,
      windowIndex,
      windowMs,
      windowStart,
      resetAt,
      escalations,
      expiresAt: resetAt + windowMs,
    })

    const remaining = Math.max(0, Math.floor(config.limit - (weightedBefore + 1)))
    return {
      result: { allowed: true, remaining, resetAt },
      escalations: 0,
    }
  }
}

/** Atomic, shared sliding-window counter rate limits for multi-instance deployments using Upstash REST. */
export class UpstashStore implements RateLimitStore {
  constructor(private readonly baseUrl: string, private readonly token: string) {}

  async get(key: string): Promise<RateLimitEntry | null> {
    const raw = await this.command(['GET', key])
    if (typeof raw !== 'string') return null
    try { return JSON.parse(raw) as RateLimitEntry } catch { return null }
  }

  async set(key: string, value: RateLimitEntry): Promise<void> {
    const ttl = Math.max(1, value.resetAt - Date.now())
    await this.command(['SET', key, JSON.stringify(value), 'PX', String(ttl)])
  }

  async increment(key: string): Promise<number> {
    const result = await this.command(['INCR', key])
    return Number(result)
  }

  async consume(key: string, config: RateLimitConfig) {
    const script = [
      'local windowMs = math.max(1, tonumber(ARGV[1]))',
      'local now = tonumber(ARGV[2])',
      'local limit = tonumber(ARGV[3])',
      'local windowIndex = math.floor(now / windowMs)',
      'local windowStart = windowIndex * windowMs',
      'local resetAt = windowStart + windowMs',
      'local elapsed = math.max(0, math.min(windowMs, now - windowStart))',
      "local vals = redis.call('HMGET', KEYS[1], 'w', 'c', 'p', 'e')",
      'local storedW = tonumber(vals[1])',
      'local currCount = tonumber(vals[2]) or 0',
      'local prevCount = tonumber(vals[3]) or 0',
      'local escalations = tonumber(vals[4]) or 0',
      'if storedW == nil or storedW < windowIndex - 1 or storedW > windowIndex then',
      '  prevCount = 0',
      '  currCount = 0',
      '  escalations = 0',
      'elseif storedW == windowIndex - 1 then',
      '  prevCount = currCount',
      '  currCount = 0',
      '  escalations = 0',
      'end',
      'local weightedBefore = (prevCount * (windowMs - elapsed)) / windowMs + currCount',
      'if weightedBefore + 1 > limit then',
      '  escalations = escalations + 1',
      "  redis.call('HSET', KEYS[1], 'w', windowIndex, 'c', currCount, 'p', prevCount, 'e', escalations)",
      "  redis.call('PEXPIRE', KEYS[1], windowMs * 2)",
      '  return {0, 0, resetAt, escalations}',
      'end',
      'currCount = currCount + 1',
      "redis.call('HSET', KEYS[1], 'w', windowIndex, 'c', currCount, 'p', prevCount, 'e', escalations)",
      "redis.call('PEXPIRE', KEYS[1], windowMs * 2)",
      'local remaining = math.max(0, math.floor(limit - (weightedBefore + 1)))',
      'return {1, remaining, resetAt, 0}',
    ].join('\n')
    const raw = await this.command(['EVAL', script, '1', key, String(config.windowMs), String(Date.now()), String(config.limit)])
    if (!Array.isArray(raw) || raw.length < 4) throw new Error('Invalid Upstash rate-limit response.')
    const [allowed, remaining, resetAt, escalations] = raw.map(Number)
    if (![allowed, remaining, resetAt, escalations].every(Number.isFinite)) throw new Error('Invalid Upstash rate-limit response.')
    return {
      result: { allowed: allowed === 1, remaining: Math.max(0, remaining), resetAt },
      escalations,
    }
  }

  private async command(args: string[]): Promise<unknown> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      cache: 'no-store',
      signal: AbortSignal.timeout(3_000),
    })
    const payload = await response.json() as { result?: unknown; error?: string }
    if (!response.ok || payload.error) throw new Error(payload.error ?? `Upstash rate-limit request failed (${response.status}).`)
    return payload.result
  }
}

// ─────────────────────────────────────────────
// Rate limit configuration
// ─────────────────────────────────────────────

export interface RateLimitConfig {
  /** Max requests allowed in the window */
  limit: number
  /** Window duration in milliseconds */
  windowMs: number
}

// Named configs — use these constants in route handlers and server actions.
export const RATE_LIMIT_CONFIGS = {
  /** Shared carrier IP ceiling is deliberately higher than the user ceiling. */
  loginIp: { limit: 50, windowMs: 15 * 60 * 1000 } satisfies RateLimitConfig,

  /** Login: 10 attempts per user per 15 min */
  loginUser: { limit: 10, windowMs: 15 * 60 * 1000 } satisfies RateLimitConfig,

  /** Shared carrier IP ceiling avoids blocking a whole household or campus. */
  signup: { limit: 20, windowMs: 60 * 60 * 1000 } satisfies RateLimitConfig,

  /** Password reset: 3 per email per hour */
  passwordReset: { limit: 3, windowMs: 60 * 60 * 1000 } satisfies RateLimitConfig,

  /** IP ceiling for recovery requests, paired with a stricter email ceiling. */
  passwordResetIp: { limit: 20, windowMs: 60 * 60 * 1000 } satisfies RateLimitConfig,

  /** Post creation: 5 per user per day */
  postCreate: { limit: 5, windowMs: 24 * 60 * 60 * 1000 } satisfies RateLimitConfig,

  /** Reactions: 30 per user per minute */
  reaction: { limit: 30, windowMs: 60 * 1000 } satisfies RateLimitConfig,

  /** Generic API: 100 per IP per minute */
  api: { limit: 100, windowMs: 60 * 1000 } satisfies RateLimitConfig,
} as const

export type RateLimitName = keyof typeof RATE_LIMIT_CONFIGS

// ─────────────────────────────────────────────
// Result
// ─────────────────────────────────────────────

export interface RateLimitResult {
  allowed: boolean
  /** Requests remaining in this window */
  remaining: number
  /** Unix ms timestamp when the window resets */
  resetAt: number
}

// ─────────────────────────────────────────────
// Singleton store — replace with RedisStore here
// ─────────────────────────────────────────────

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN
const sharedStoreConfigured = Boolean(upstashUrl && upstashToken)
const requireSharedStore = process.env.RATE_LIMIT_REQUIRE_SHARED_STORE === 'true'
if (requireSharedStore && !sharedStoreConfigured) {
  throw new Error('RATE_LIMIT_REQUIRE_SHARED_STORE is enabled, but Upstash Redis REST credentials are missing.')
}

const defaultStore: RateLimitStore = sharedStoreConfigured
  ? new UpstashStore(upstashUrl!, upstashToken!)
  : new MemoryStore()

// Threshold at which we emit an escalation audit event
const ESCALATION_THRESHOLD = 3
const keyLocks = new Map<string, Promise<void>>()

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

/**
 * Check and record a rate-limit attempt.
 *
 * @param key    - Unique key, e.g. `login:ip:${ip}` or `post:user:${userId}`
 * @param config - Limit and window configuration
 * @param store  - Optional store override (useful for testing)
 */
export async function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  store: RateLimitStore = defaultStore
): Promise<RateLimitResult> {
  if (store.consume) {
    try {
      const { result, escalations } = await store.consume(key, config)
      if (escalations >= ESCALATION_THRESHOLD) {
        void auditLog({ action: 'RATE_LIMIT_ESCALATION', resource: 'rate_limit', metadata: { key, limit: config.limit, windowMs: config.windowMs, escalations } })
      }
      return result
    } catch (error) {
      console.error('[rate-limit] Shared store unavailable; denying request temporarily.', error)
      return { allowed: false, remaining: 0, resetAt: Date.now() + Math.min(config.windowMs, 60_000) }
    }
  }
  // get/set is a read-modify-write sequence. Serialize calls per key in this
  // process so bursts cannot all observe the same count and exceed the limit.
  const previous = keyLocks.get(key) ?? Promise.resolve()
  let release!: () => void
  const lock = new Promise<void>((resolve) => { release = resolve })
  keyLocks.set(key, lock)
  await previous
  try {
  const now = Date.now()
  const resetAt = now + config.windowMs

  const entry = await store.get(key)

  // First request in this window
  if (!entry) {
    const newEntry: RateLimitEntry = {
      count: 1,
      resetAt,
      escalations: 0,
    }
    await store.set(key, newEntry)
    return {
      allowed: true,
      remaining: config.limit - 1,
      resetAt,
    }
  }

  // Window still active — check limit
  if (entry.count >= config.limit) {
    // Increment escalation counter
    entry.escalations += 1
    await store.set(key, entry)

    // Emit audit escalation if threshold reached
    if (entry.escalations >= ESCALATION_THRESHOLD) {
      // Fire and forget
      void auditLog({
        action: 'RATE_LIMIT_ESCALATION',
        resource: 'rate_limit',
        metadata: {
          key,
          limit: config.limit,
          windowMs: config.windowMs,
          escalations: entry.escalations,
        },
      })
    }

    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
    }
  }

  // Allowed — increment
  entry.count += 1
  await store.set(key, entry)

  return {
    allowed: true,
    remaining: config.limit - entry.count,
    resetAt: entry.resetAt,
  }
  } finally {
    release()
    if (keyLocks.get(key) === lock) keyLocks.delete(key)
  }
}

/**
 * Convenience: check rate limit by named config.
 */
export async function checkNamedRateLimit(
  name: RateLimitName,
  key: string,
  store?: RateLimitStore
): Promise<RateLimitResult> {
  const configuredLimit: Partial<Record<RateLimitName, number>> = {
    loginIp: env.RATE_LIMIT_LOGIN_IP,
    loginUser: env.RATE_LIMIT_LOGIN_USER,
    signup: env.RATE_LIMIT_SIGNUP,
    passwordReset: env.RATE_LIMIT_PASSWORD_RESET,
    passwordResetIp: env.RATE_LIMIT_PASSWORD_RESET_IP,
    reaction: env.RATE_LIMIT_REACTION,
    api: env.RATE_LIMIT_API,
  }
  const config = { ...RATE_LIMIT_CONFIGS[name], limit: configuredLimit[name] ?? RATE_LIMIT_CONFIGS[name].limit }
  return checkRateLimit(key, config, store)
}
