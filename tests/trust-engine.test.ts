/**
 * Tests for src/modules/trust/engine.ts
 *
 * Uses Node.js built-in test runner (node:test).
 * These tests cover pure logic (getTrustLevel, weight constants, clamping)
 * without requiring a database connection.
 *
 * Run with: npx tsx --test tests/trust-engine.test.ts
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  getTrustLevel,
  TRUST_EVENT_WEIGHTS,
  TRUST_MIN,
  TRUST_MAX,
  TRUST_DEFAULT,
  TRUST_LOW_THRESHOLD,
} from '../src/modules/trust/engine'

// ─────────────────────────────────────────────
// getTrustLevel
// ─────────────────────────────────────────────

describe('getTrustLevel', () => {
  it('returns "low" for score 0', () => {
    assert.equal(getTrustLevel(0), 'low')
  })

  it('returns "low" for score below threshold (49)', () => {
    assert.equal(getTrustLevel(49), 'low')
  })

  it('returns "medium" at the low threshold boundary (50)', () => {
    assert.equal(getTrustLevel(50), 'medium')
  })

  it('returns "medium" for score 100 (default)', () => {
    assert.equal(getTrustLevel(100), 'medium')
  })

  it('returns "medium" for score 299', () => {
    assert.equal(getTrustLevel(299), 'medium')
  })

  it('returns "high" for score 300', () => {
    assert.equal(getTrustLevel(300), 'high')
  })

  it('returns "high" for score 1000 (max)', () => {
    assert.equal(getTrustLevel(1000), 'high')
  })
})

// ─────────────────────────────────────────────
// Score constants
// ─────────────────────────────────────────────

describe('trust score constants', () => {
  it('TRUST_MIN is 0', () => {
    assert.equal(TRUST_MIN, 0)
  })

  it('TRUST_MAX is 1000', () => {
    assert.equal(TRUST_MAX, 1000)
  })

  it('TRUST_DEFAULT is 100', () => {
    assert.equal(TRUST_DEFAULT, 100)
  })

  it('TRUST_LOW_THRESHOLD is 50', () => {
    assert.equal(TRUST_LOW_THRESHOLD, 50)
  })
})

// ─────────────────────────────────────────────
// Event weights
// ─────────────────────────────────────────────

describe('TRUST_EVENT_WEIGHTS', () => {
  it('POST_APPROVED gives +10', () => {
    assert.equal(TRUST_EVENT_WEIGHTS['POST_APPROVED'], 10)
  })

  it('POST_REJECTED gives -15', () => {
    assert.equal(TRUST_EVENT_WEIGHTS['POST_REJECTED'], -15)
  })

  it('POST_REMOVED gives -20', () => {
    assert.equal(TRUST_EVENT_WEIGHTS['POST_REMOVED'], -20)
  })

  it('REACTION_GIVEN gives +1', () => {
    assert.equal(TRUST_EVENT_WEIGHTS['REACTION_GIVEN'], 1)
  })

  it('RATE_LIMIT_HIT gives -5', () => {
    assert.equal(TRUST_EVENT_WEIGHTS['RATE_LIMIT_HIT'], -5)
  })

  it('LOGIN_SUCCESS gives 0', () => {
    assert.equal(TRUST_EVENT_WEIGHTS['LOGIN_SUCCESS'], 0)
  })

  it('AWARENESS_COMPLETED gives +5', () => {
    assert.equal(TRUST_EVENT_WEIGHTS['AWARENESS_COMPLETED'], 5)
  })
})

// ─────────────────────────────────────────────
// Clamping logic (pure — tested without DB)
// ─────────────────────────────────────────────

describe('score clamping logic', () => {
  function clamp(score: number, weight: number): number {
    return Math.min(TRUST_MAX, Math.max(TRUST_MIN, score + weight))
  }

  it('clamps below 0 to 0', () => {
    assert.equal(clamp(10, -20), 0)
  })

  it('clamps above 1000 to 1000', () => {
    assert.equal(clamp(990, 20), 1000)
  })

  it('applies positive weight correctly', () => {
    assert.equal(clamp(100, 10), 110)
  })

  it('applies negative weight correctly', () => {
    assert.equal(clamp(100, -15), 85)
  })

  it('stays at minimum when applying large penalty', () => {
    assert.equal(clamp(0, -100), 0)
  })

  it('stays at maximum when applying large bonus', () => {
    assert.equal(clamp(1000, 100), 1000)
  })
})

// ─────────────────────────────────────────────
// Trust level thresholds sanity
// ─────────────────────────────────────────────

describe('trust level thresholds', () => {
  const cases: Array<[number, 'low' | 'medium' | 'high']> = [
    [0, 'low'],
    [1, 'low'],
    [49, 'low'],
    [50, 'medium'],
    [100, 'medium'],
    [200, 'medium'],
    [299, 'medium'],
    [300, 'high'],
    [500, 'high'],
    [1000, 'high'],
  ]

  for (const [score, expected] of cases) {
    it(`score ${score} → "${expected}"`, () => {
      assert.equal(getTrustLevel(score), expected)
    })
  }
})
