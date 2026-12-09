/**
 * Tests for Algorithm Upgrade #2:
 * - Mathematical PII checksum verification (Verhoeff D5 + Luhn mod-10)
 * - Password entropy and pattern-strength analysis
 *
 * Run with: npx tsx --test tests/pii-checksum-password.test.ts
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterContent,
  verifyVerhoeff,
  verifyLuhn,
} from '../src/lib/content-filter/index'
import {
  calculatePasswordEntropy,
  analyzePasswordStrength,
  passwordSchema,
} from '../src/lib/validation/schemas/auth'

// ─────────────────────────────────────────────
// Verhoeff D5 checksum & Aadhaar false-positive elimination
// ─────────────────────────────────────────────

describe('verifyVerhoeff (UIDAI Aadhaar D5 checksum)', () => {
  it('accepts valid Verhoeff 12-digit Aadhaar numbers (plain, spaced, hyphenated)', () => {
    assert.equal(verifyVerhoeff('234567890124'), true)
    assert.equal(verifyVerhoeff('2345 6789 0124'), true)
    assert.equal(verifyVerhoeff('2345-6789-0124'), true)
    assert.equal(verifyVerhoeff('123456789010'), true)
  })

  it('rejects invalid 12-digit numbers, single-digit errors, and adjacent transpositions', () => {
    assert.equal(verifyVerhoeff('123456789012'), false)
    assert.equal(verifyVerhoeff('000000000000'), false)
    assert.equal(verifyVerhoeff('111111111111'), false)
    // Single-digit mutation of 234567890124
    assert.equal(verifyVerhoeff('234567890125'), false)
    // Adjacent transposition of 234567890124 (swap 1 and 2)
    assert.equal(verifyVerhoeff('234567890214'), false)
  })

  it('rejects empty, single-digit, and non-digit inputs', () => {
    assert.equal(verifyVerhoeff(''), false)
    assert.equal(verifyVerhoeff('0'), false)
    assert.equal(verifyVerhoeff('2345abcd0124'), false)
  })
})

describe('filterContent — Verhoeff Aadhaar filtering', () => {
  it('blocks a real Verhoeff-valid 12-digit Aadhaar (even after a clean 12-digit ID)', () => {
    const plain = filterContent('Shared Aadhaar 234567890124 in chat')
    assert.equal(plain.clean, false)
    assert.equal(plain.reason, 'content.filter.aadhaar')

    const spaced = filterContent('Aadhaar: 2345 6789 0124')
    assert.equal(spaced.clean, false)
    assert.equal(spaced.reason, 'content.filter.aadhaar')

    const secondValid = filterContent('Ticket 123456789012 Aadhaar 2345-6789-0124')
    assert.equal(secondValid.clean, false)
    assert.equal(secondValid.reason, 'content.filter.aadhaar')
  })

  it('allows random 12-digit reference IDs and timestamps that fail Verhoeff', () => {
    assert.deepEqual(filterContent('Complaint reference ID 123456789012 was filed'), {
      clean: true,
    })
    assert.deepEqual(filterContent('Reference 1234 5678 9012 confirmed'), {
      clean: true,
    })
    assert.deepEqual(filterContent('Order ID 000000000000 ignored'), {
      clean: true,
    })
  })
})

// ─────────────────────────────────────────────
// Luhn mod-10 checksum & payment card filtering
// ─────────────────────────────────────────────

describe('verifyLuhn (13-19 digit payment cards)', () => {
  it('accepts valid Luhn card numbers across 13, 15, 16, and 19 digits', () => {
    assert.equal(verifyLuhn('4222222222222'), true) // 13-digit Visa
    assert.equal(verifyLuhn('378282246310005'), true) // 15-digit Amex
    assert.equal(verifyLuhn('4111111111111111'), true) // 16-digit Visa
    assert.equal(verifyLuhn('4111 1111 1111 1111'), true)
    assert.equal(verifyLuhn('4111-1111-1111-1111'), true)
    assert.equal(verifyLuhn('5105105105105105103'), true) // 19-digit
  })

  it('rejects invalid Luhn numbers and malformed inputs', () => {
    assert.equal(verifyLuhn('4111111111111'), false)
    assert.equal(verifyLuhn('4111111111111112'), false)
    assert.equal(verifyLuhn('378282246310006'), false)
    assert.equal(verifyLuhn('5105105105105105104'), false)
    assert.equal(verifyLuhn(''), false)
    assert.equal(verifyLuhn('4111abcd11111111'), false)
  })
})

describe('filterContent — Luhn payment card filtering', () => {
  it('blocks Luhn-valid 13-19 digit cards (consecutive, spaced, and hyphenated)', () => {
    for (const sample of [
      'Card 4222222222222 charged',
      'Amex 3782 822463 10005 leaked',
      'Visa 4111 1111 1111 1111 shared',
      'Card 4111-1111-1111-1111 stolen',
      'PAN19 5105105105105105103 exposed',
    ]) {
      const result = filterContent(sample)
      assert.equal(result.clean, false, `Expected block for: ${sample}`)
      assert.equal(result.reason, 'content.filter.card')
    }
  })

  it('allows non-Luhn 13-19 digit timestamps and tracking IDs without false flags', () => {
    assert.deepEqual(filterContent('Event timestamp 1712345678901 recorded'), {
      clean: true,
    })
    assert.deepEqual(filterContent('Tracking number 4111111111111112 closed'), {
      clean: true,
    })
    assert.deepEqual(filterContent('Grouped ID 4111 1111 1111 1112 archived'), {
      clean: true,
    })
    assert.deepEqual(filterContent('Placeholder 0000000000000000 ignored'), {
      clean: true,
    })
  })
})

// ─────────────────────────────────────────────
// Password entropy & pattern strength
// ─────────────────────────────────────────────

describe('calculatePasswordEntropy', () => {
  it('returns 0 for empty or single-character repeated strings', () => {
    assert.equal(calculatePasswordEntropy(''), 0)
    assert.equal(calculatePasswordEntropy('aaaaaaaaaaaa'), 0)
  })

  it('penalizes repetitive passwords compared to diverse passwords of equal length', () => {
    const repetitive = calculatePasswordEntropy('Aaaaaaaaaa1!')
    const diverse = calculatePasswordEntropy('X9#kM2$pL7@q')
    assert.ok(diverse > 70, `expected diverse entropy > 70, got ${diverse}`)
    assert.ok(repetitive < 30, `expected repetitive entropy < 30, got ${repetitive}`)
    assert.ok(diverse > repetitive)
  })
})

describe('analyzePasswordStrength & passwordSchema', () => {
  it('scores strong diverse passphrases highly and accepts them in passwordSchema', () => {
    for (const strong of [
      'Str0ng!Pass@word',
      'CorrectHorseBattery!42',
      'M@dh3sh#9K!xQ4',
    ]) {
      const analysis = analyzePasswordStrength(strong)
      assert.equal(analysis.acceptable, true, `Expected acceptable for ${strong}`)
      assert.ok(
        analysis.strength === 'strong' || analysis.strength === 'very-strong',
        `Expected strong/very-strong for ${strong}, got ${analysis.strength}`
      )
      assert.equal(passwordSchema.safeParse(strong).success, true)
    }
  })

  it('penalizes and rejects keyboard walks, sequential runs, and repeated characters', () => {
    const walks = [
      { pw: 'Qwerty12345!', expectedPenalty: 'keyboard_walk' },
      { pw: 'Asdfghjkl12!', expectedPenalty: 'keyboard_walk' },
      { pw: 'Abcdefgh123!', expectedPenalty: 'sequential_chars' },
      { pw: 'Aaaaaaaaaa1!', expectedPenalty: 'repeated_chars' },
      { pw: 'Passw0rd123!', expectedPenalty: 'common_pattern' },
    ]

    for (const { pw, expectedPenalty } of walks) {
      const analysis = analyzePasswordStrength(pw)
      assert.ok(
        analysis.penalties.includes(expectedPenalty),
        `Expected penalty ${expectedPenalty} for ${pw}, got ${analysis.penalties.join(', ')}`
      )
      assert.equal(analysis.acceptable, false, `Expected unacceptable for ${pw}`)
      assert.ok(
        analysis.effectiveEntropy < analysis.entropy || analysis.entropy < 50,
        `Expected reduced/low entropy for ${pw}`
      )
      assert.equal(
        passwordSchema.safeParse(pw).success,
        false,
        `Expected passwordSchema to reject ${pw}`
      )
    }
  })
})
