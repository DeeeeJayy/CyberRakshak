/**
 * Tests for Algorithm Upgrade #3:
 * - Sliding-Window Counter Rate Limiter (src/lib/rate-limit/index.ts)
 * - 64-bit SimHash Near-Duplicate Campaign Detection (src/modules/trust/engine.ts & simhash.ts)
 *
 * Run with: npx tsx --test tests/sliding-window-simhash.test.ts
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  checkRateLimit,
  computeSlidingWindowCount,
  MemoryStore,
  UpstashStore,
  type RateLimitConfig,
} from '../src/lib/rate-limit/index'
import {
  computeSimHash64,
  hammingDistance64,
  isNearDuplicateCampaign,
  evaluateSubmissionCampaignRisk,
  TRUST_EVENT_WEIGHTS,
} from '../src/modules/trust/engine'

;(process.env as Record<string, string | undefined>).NODE_ENV = 'test'

// ─────────────────────────────────────────────
// Sliding-Window Counter Rate Limiter
// ─────────────────────────────────────────────

describe('Sliding-Window Counter Rate Limiter', () => {
  it('computes weighted sliding-window count accurately', () => {
    // prevCount=5, currCount=0, elapsed=100ms of 1000ms -> 5 * 0.9 + 0 = 4.5
    assert.equal(computeSlidingWindowCount(5, 0, 100, 1000), 4.5)
    // prevCount=5, currCount=2, elapsed=500ms of 1000ms -> 5 * 0.5 + 2 = 4.5
    assert.equal(computeSlidingWindowCount(5, 2, 500, 1000), 4.5)
    // prevCount=5, currCount=1, elapsed=1000ms of 1000ms -> 5 * 0 + 1 = 1
    assert.equal(computeSlidingWindowCount(5, 1, 1000, 1000), 1)
  })

  it('prevents 2x boundary-burst bypass across adjacent windows', async () => {
    let now = 900 // Near end of window [0, 1000)
    const store = new MemoryStore(() => now)
    const config: RateLimitConfig = { limit: 5, windowMs: 1000 }

    // Exhaust all 5 requests at t = 900ms
    for (let i = 0; i < 5; i++) {
      const res = await checkRateLimit('user:burst', config, store)
      assert.equal(res.allowed, true)
    }

    // Move just across the window boundary to t = 1100ms (elapsed = 100ms in window 2).
    // Weighted previous count = 5 * (900 / 1000) = 4.5 -> 4.5 + 1 = 5.5 > 5 -> blocked!
    now = 1100
    const boundaryAttempt = await checkRateLimit('user:burst', config, store)
    assert.equal(boundaryAttempt.allowed, false)
    assert.equal(boundaryAttempt.remaining, 0)
    assert.equal(boundaryAttempt.resetAt, 2000)
  })

  it('gradually restores capacity as the current window elapses', async () => {
    let now = 950 // Window [0, 1000)
    const store = new MemoryStore(() => now)
    const config: RateLimitConfig = { limit: 5, windowMs: 1000 }

    for (let i = 0; i < 5; i++) {
      assert.equal((await checkRateLimit('user:decay', config, store)).allowed, true)
    }

    // At t = 1500ms (50% into window 2): weighted prev = 5 * 0.5 = 2.5 -> allows 2 more (3.5, 4.5 <= 5)
    now = 1500
    const r1 = await checkRateLimit('user:decay', config, store)
    assert.equal(r1.allowed, true)
    assert.equal(r1.remaining, 1)

    const r2 = await checkRateLimit('user:decay', config, store)
    assert.equal(r2.allowed, true)
    assert.equal(r2.remaining, 0)

    // 3rd request at t = 1500ms pushes weighted count to 2.5 + 3 = 5.5 > 5 -> blocked
    const r3 = await checkRateLimit('user:decay', config, store)
    assert.equal(r3.allowed, false)
    assert.equal(r3.remaining, 0)

    // After skipping a full window (t = 3100ms), previous window decays completely to 0
    now = 3100
    const fresh = await checkRateLimit('user:decay', config, store)
    assert.equal(fresh.allowed, true)
    assert.equal(fresh.remaining, 4)
  })

  it('enforces limit under concurrent MemoryStore bursts', async () => {
    const now = 5_000
    const store = new MemoryStore(() => now)
    const config: RateLimitConfig = { limit: 4, windowMs: 1000 }

    const results = await Promise.all(
      Array.from({ length: 20 }, () => checkRateLimit('concurrent:memory', config, store))
    )

    assert.equal(results.filter((r) => r.allowed).length, 4)
    assert.equal(results.filter((r) => !r.allowed).length, 16)
  })

  it('executes sliding-window Lua script in UpstashStore', async () => {
    const originalFetch = globalThis.fetch
    let capturedArgs: string[] = []
    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      capturedArgs = JSON.parse(String(init?.body ?? '[]')) as string[]
      return new Response(JSON.stringify({ result: [1, 3, 2_000, 0] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }) as typeof fetch

    try {
      const store = new UpstashStore('https://redis.example.test', 'test-token')
      const res = await checkRateLimit('upstash:key', { limit: 5, windowMs: 1000 }, store)
      assert.equal(res.allowed, true)
      assert.equal(res.remaining, 3)
      assert.equal(res.resetAt, 2_000)
      assert.equal(capturedArgs[0], 'EVAL')
      assert.ok(capturedArgs[1].includes('weightedBefore'))
      assert.ok(capturedArgs[1].includes('HMGET'))
      assert.equal(capturedArgs[3], 'upstash:key')
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})

// ─────────────────────────────────────────────
// 64-bit SimHash Near-Duplicate Campaign Detection
// ─────────────────────────────────────────────

describe('64-bit SimHash Near-Duplicate Campaign Detection', () => {
  const SCAM_TEMPLATE =
    'Urgent KYC alert! Your bank account will be blocked today. Click http://sbi-kyc.example.com/123 and share OTP immediately to verify your identity.'

  it('computes deterministic 64-bit fingerprints and exact Hamming distances', () => {
    const fp1 = computeSimHash64(SCAM_TEMPLATE)
    const fp2 = computeSimHash64(SCAM_TEMPLATE)
    assert.equal(typeof fp1, 'bigint')
    assert.equal(fp1, fp2)
    assert.equal(hammingDistance64(fp1, fp2), 0)

    const emptyFp = computeSimHash64('   !!!   ')
    assert.equal(emptyFp, BigInt(0))

    assert.equal(hammingDistance64(BigInt('0x0'), BigInt('0xffffffffffffffff')), 64)
    assert.equal(hammingDistance64(BigInt('0b10110'), BigInt('0b11100')), 2)
  })

  it('detects identical and slightly paraphrased scam templates within Hamming distance <= 3', () => {
    const punctAndCaseVariant =
      'URGENT KYC ALERT: Your bank account will be blocked today!! Click http://sbi-kyc.example.com/123 and share OTP immediately to verify your identity.'
    const urlIdVariant =
      'Urgent KYC alert! Your bank account will be blocked today. Click http://sbi-kyc.example.com/999 and share OTP immediately to verify your identity.'
    const singleWordVariant =
      'Urgent KYC alert! Your bank account will be suspended today. Click http://sbi-kyc.example.com/123 and share OTP immediately to verify your identity.'

    const corpusFp = computeSimHash64(SCAM_TEMPLATE)

    for (const variant of [SCAM_TEMPLATE, punctAndCaseVariant, urlIdVariant, singleWordVariant]) {
      const result = isNearDuplicateCampaign(variant, [corpusFp])
      assert.equal(result.isDuplicate, true, `Expected duplicate for variant: ${variant}`)
      assert.ok(
        result.minDistance <= 3,
        `Expected Hamming distance <= 3, got ${result.minDistance}`
      )
    }
  })

  it('assigns high Hamming distance to unrelated legitimate or distinct posts', () => {
    const unrelatedPosts = [
      'How to enable two-factor authentication on your personal email account using an authenticator app for stronger security.',
      'Always verify the sender domain before downloading unexpected PDF invoices from unknown contacts.',
      'Congratulations! You have won Rs 50000 cashback in our festival lucky draw. Send your UPI PIN now to claim reward.',
    ]

    for (const post of unrelatedPosts) {
      const result = isNearDuplicateCampaign(post, [SCAM_TEMPLATE])
      assert.equal(result.isDuplicate, false)
      assert.ok(
        result.minDistance > 10,
        `Expected high Hamming distance (> 10), got ${result.minDistance}`
      )
    }
  })

  it('handles empty corpus without false positives', () => {
    const result = isNearDuplicateCampaign(SCAM_TEMPLATE, [])
    assert.equal(result.isDuplicate, false)
    assert.equal(result.minDistance, 64)
    assert.equal(result.fingerprint, computeSimHash64(SCAM_TEMPLATE))
  })

  it('evaluates campaign risk and maps to CAMPAIGN_SPAM_DETECTED trust event', () => {
    assert.equal(TRUST_EVENT_WEIGHTS.CAMPAIGN_SPAM_DETECTED, -25)

    const duplicateRisk = evaluateSubmissionCampaignRisk(
      'Urgent KYC alert! Your bank account will be suspended today. Click http://sbi-kyc.example.com/123 and share OTP immediately to verify your identity.',
      [SCAM_TEMPLATE]
    )
    assert.equal(duplicateRisk.isDuplicate, true)
    assert.equal(duplicateRisk.trustDelta, -25)
    assert.deepEqual(duplicateRisk.recommendedEvent, {
      type: 'CAMPAIGN_SPAM_DETECTED',
      weight: -25,
    })

    const cleanRisk = evaluateSubmissionCampaignRisk(
      'Remember to lock your SIM card with a carrier PIN to prevent SIM swap fraud.',
      [SCAM_TEMPLATE]
    )
    assert.equal(cleanRisk.isDuplicate, false)
    assert.equal(cleanRisk.trustDelta, 0)
    assert.equal(cleanRisk.recommendedEvent, null)
  })
})
