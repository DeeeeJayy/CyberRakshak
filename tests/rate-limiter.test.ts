/**
 * Tests for src/lib/rate-limit/index.ts
 *
 * Uses Node.js built-in test runner (node:test).
 * Run with: npx tsx --test tests/rate-limiter.test.ts
 */

import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  checkRateLimit,
  type RateLimitConfig,
  type RateLimitStore,
  type RateLimitEntry,
} from '../src/lib/rate-limit/index'

;(process.env as Record<string, string | undefined>).NODE_ENV = 'test'

// ─────────────────────────────────────────────
// In-memory test store (same logic as MemoryStore but injectable)
// ─────────────────────────────────────────────

class TestStore implements RateLimitStore {
  public readonly data = new Map<string, RateLimitEntry>()

  async get(key: string): Promise<RateLimitEntry | null> {
    const entry = this.data.get(key)
    if (!entry) return null
    if (Date.now() > entry.resetAt) {
      this.data.delete(key)
      return null
    }
    return entry
  }

  async set(key: string, value: RateLimitEntry): Promise<void> {
    this.data.set(key, value)
  }

  async increment(key: string): Promise<number> {
    const entry = this.data.get(key)
    if (!entry || Date.now() > entry.resetAt) return 1
    entry.count += 1
    return entry.count
  }
}

const SHORT_WINDOW: RateLimitConfig = { limit: 3, windowMs: 1000 }

describe('checkRateLimit', () => {
  let store: TestStore

  beforeEach(() => {
    store = new TestStore()
  })

  it('allows the first request', async () => {
    const result = await checkRateLimit('test:key', SHORT_WINDOW, store)
    assert.equal(result.allowed, true)
    assert.equal(result.remaining, 2)
  })

  it('allows up to the limit', async () => {
    for (let i = 0; i < 3; i++) {
      const r = await checkRateLimit('test:key', SHORT_WINDOW, store)
      assert.equal(r.allowed, true)
    }
  })

  it('blocks on exceeding the limit', async () => {
    for (let i = 0; i < 3; i++) {
      await checkRateLimit('test:key', SHORT_WINDOW, store)
    }
    const r = await checkRateLimit('test:key', SHORT_WINDOW, store)
    assert.equal(r.allowed, false)
    assert.equal(r.remaining, 0)
  })

  it('resets after window expires', async () => {
    // Exhaust
    for (let i = 0; i < 3; i++) {
      await checkRateLimit('test:key', SHORT_WINDOW, store)
    }

    // Manually expire by clearing the store (simulates window reset)
    store.data.delete('test:key')

    const r = await checkRateLimit('test:key', SHORT_WINDOW, store)
    assert.equal(r.allowed, true)
    assert.equal(r.remaining, 2)
  })

  it('tracks remaining count correctly', async () => {
    const r1 = await checkRateLimit('counter:key', SHORT_WINDOW, store)
    assert.equal(r1.remaining, 2)

    const r2 = await checkRateLimit('counter:key', SHORT_WINDOW, store)
    assert.equal(r2.remaining, 1)

    const r3 = await checkRateLimit('counter:key', SHORT_WINDOW, store)
    assert.equal(r3.remaining, 0)
  })

  it('uses separate windows for different keys', async () => {
    // Exhaust key A
    for (let i = 0; i < 3; i++) {
      await checkRateLimit('key:A', SHORT_WINDOW, store)
    }
    const blocked = await checkRateLimit('key:A', SHORT_WINDOW, store)
    assert.equal(blocked.allowed, false)

    // Key B is independent
    const allowed = await checkRateLimit('key:B', SHORT_WINDOW, store)
    assert.equal(allowed.allowed, true)
  })

  it('returns a resetAt timestamp in the future', async () => {
    const before = Date.now()
    const r = await checkRateLimit('ts:key', SHORT_WINDOW, store)
    assert.ok(r.resetAt > before)
    assert.ok(r.resetAt <= before + SHORT_WINDOW.windowMs + 50) // small tolerance
  })

  it('does not exceed the configured limit under concurrent requests', async () => {
    const results = await Promise.all(Array.from({ length: 40 }, () => checkRateLimit('burst:key', SHORT_WINDOW, store)))
    assert.equal(results.filter((result) => result.allowed).length, SHORT_WINDOW.limit)
    assert.equal(results.filter((result) => !result.allowed).length, 40 - SHORT_WINDOW.limit)
  })

  it('delegates shared-store checks to the atomic consume operation', async () => {
    let consumedKey = ''
    let consumedConfig: RateLimitConfig | undefined
    const sharedStore: RateLimitStore = {
      get: (key) => store.get(key),
      set: (key, value) => store.set(key, value),
      increment: (key) => store.increment(key),
      consume: async (key, config) => {
        consumedKey = key
        consumedConfig = config
        return { result: { allowed: true, remaining: 2, resetAt: Date.now() + config.windowMs }, escalations: 0 }
      },
    }

    const result = await checkRateLimit('shared:key', SHORT_WINDOW, sharedStore)
    assert.equal(result.allowed, true)
    assert.equal(result.remaining, 2)
    assert.equal(consumedKey, 'shared:key')
    assert.deepEqual(consumedConfig, SHORT_WINDOW)
  })

  it('fails closed if the shared rate-limit store is unavailable', async () => {
    const sharedStore: RateLimitStore = {
      get: (key) => store.get(key),
      set: (key, value) => store.set(key, value),
      increment: (key) => store.increment(key),
      consume: async () => { throw new Error('simulated Redis outage') },
    }
    const result = await checkRateLimit('shared:outage', SHORT_WINDOW, sharedStore)
    assert.equal(result.allowed, false)
    assert.equal(result.remaining, 0)
    assert.ok(result.resetAt > Date.now())
  })
})
