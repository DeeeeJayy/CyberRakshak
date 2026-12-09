/**
 * Tests for src/modules/intelligence/phishing-risk.ts
 *
 * Uses Node.js built-in test runner (node:test).
 * Run with: npx tsx --test tests/phishing-risk.test.ts
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  assessPhishingRisk,
  calculateShannonEntropy,
  damerauLevenshteinDistance,
  detectHomographOrPunycode,
} from '../src/modules/intelligence'

// ─────────────────────────────────────────────
// Shannon entropy
// ─────────────────────────────────────────────

describe('calculateShannonEntropy', () => {
  it('returns 0 for empty string and single-character repeats', () => {
    assert.equal(calculateShannonEntropy(''), 0)
    assert.equal(calculateShannonEntropy('aaaaaa'), 0)
  })

  it('computes exact entropy for uniform distributions', () => {
    assert.equal(calculateShannonEntropy('ab'), 1)
    assert.equal(calculateShannonEntropy('abcd'), 2)
  })

  it('scores random DGA-like strings higher than normal words', () => {
    const normal = calculateShannonEntropy('onlinesbi')
    const random = calculateShannonEntropy('x9k2m8q4z7p1w3v5')
    assert.ok(random > 3.5, `expected high entropy > 3.5, got ${random}`)
    assert.ok(random > normal, `expected random (${random}) > normal (${normal})`)
  })
})

// ─────────────────────────────────────────────
// Damerau-Levenshtein distance
// ─────────────────────────────────────────────

describe('damerauLevenshteinDistance', () => {
  it('returns 0 for identical strings and length for empty comparisons', () => {
    assert.equal(damerauLevenshteinDistance('sbi.co.in', 'sbi.co.in'), 0)
    assert.equal(damerauLevenshteinDistance('', 'sbi'), 3)
    assert.equal(damerauLevenshteinDistance('sbi', ''), 3)
  })

  it('counts single substitution, insertion, deletion, and adjacent transposition as 1', () => {
    assert.equal(damerauLevenshteinDistance('sbi.co.in', 'sbl.co.in'), 1)
    assert.equal(damerauLevenshteinDistance('paytm.com', 'paytm.co'), 1)
    assert.equal(damerauLevenshteinDistance('hdfcbank.com', 'hdfcbankk.com'), 1)
    assert.equal(damerauLevenshteinDistance('icicibank', 'icicibnak'), 1)
  })
})

// ─────────────────────────────────────────────
// Homograph / Punycode detection
// ─────────────────────────────────────────────

describe('detectHomographOrPunycode', () => {
  it('returns detected=false for clean ASCII hostnames', () => {
    const result = detectHomographOrPunycode('www.sbi.co.in')
    assert.equal(result.detected, false)
    assert.equal(result.hasPunycode, false)
    assert.equal(result.hasMixedScripts, false)
    assert.equal(result.hasConfusableChars, false)
  })

  it('detects xn-- punycode labels', () => {
    const result = detectHomographOrPunycode('xn--sbi-1dd.co.in')
    assert.equal(result.detected, true)
    assert.equal(result.hasPunycode, true)
    assert.deepEqual(result.punycodeLabels, ['xn--sbi-1dd'])
  })

  it('detects mixed-script Cyrillic/Latin confusable hostnames', () => {
    // Uses Cyrillic small letter dze (\u0455) instead of ASCII 's'
    const result = detectHomographOrPunycode('\u0455bi.co.in')
    assert.equal(result.detected, true)
    assert.equal(result.hasMixedScripts, true)
    assert.equal(result.hasConfusableChars, true)
    assert.ok(result.scripts.includes('Cyrillic'))
    assert.ok(result.scripts.includes('Latin'))
  })
})

// ─────────────────────────────────────────────
// Legitimate Indian domains
// ─────────────────────────────────────────────

describe('assessPhishingRisk — legitimate Indian domains', () => {
  const officialUrls = [
    'https://www.sbi.co.in/web/personal-banking/home',
    'https://hdfcbank.com',
    'https://www.icicibank.com',
    'https://www.npci.org.in',
    'https://myaadhaar.uidai.gov.in',
    'https://www.cert-in.org.in',
    'https://cybercrime.gov.in',
    'https://www.incometax.gov.in/iec/foportal/',
    'https://paytm.com',
    'https://www.phonepe.com',
  ]

  for (const url of officialUrls) {
    it(`scores official domain as low risk: ${url}`, () => {
      const result = assessPhishingRisk({ url })
      assert.equal(result.severity, 'low')
      assert.equal(result.score, 0)
      assert.equal(result.signals.length, 0)
      assert.ok(result.metrics.closestTarget)
      assert.equal(result.metrics.closestTarget.distance, 0)
    })
  }
})

// ─────────────────────────────────────────────
// Typosquatting & brand impersonation
// ─────────────────────────────────────────────

describe('assessPhishingRisk — typosquatted & impersonated Indian domains', () => {
  it('flags edit-distance typosquatting (sbl.co.in)', () => {
    const result = assessPhishingRisk({ url: 'https://sbl.co.in/login' })
    assert.ok(result.score >= 50, `expected score >= 50, got ${result.score}`)
    assert.ok(result.severity === 'high' || result.severity === 'critical')
    assert.ok(result.signals.some((s) => s.code === 'TARGET_TYPOSQUATTING'))
    assert.equal(result.metrics.closestTarget?.domain, 'sbi.co.in')
    assert.equal(result.metrics.closestTarget?.distance, 1)
  })

  it('flags transposed brand domain (icicibnak.com)', () => {
    const result = assessPhishingRisk({ url: 'https://icicibnak.com' })
    assert.ok(result.signals.some((s) => s.code === 'TARGET_TYPOSQUATTING'))
    assert.equal(result.metrics.closestTarget?.domain, 'icicibank.com')
    assert.equal(result.metrics.closestTarget?.distance, 1)
  })

  it('flags combo-squatted brand domain (sbi-kyc-update.co.in)', () => {
    const result = assessPhishingRisk({ url: 'http://sbi-kyc-update.co.in/verify' })
    assert.ok(result.score >= 50, `expected score >= 50, got ${result.score}`)
    assert.ok(result.severity === 'high' || result.severity === 'critical')
    assert.ok(result.signals.some((s) => s.code === 'BRAND_IMPERSONATION'))
    assert.ok(result.signals.some((s) => s.code === 'SUSPICIOUS_URL_KEYWORDS'))
    assert.ok(result.signals.some((s) => s.code === 'NON_HTTPS'))
  })

  it('flags brand placed in subdomain of attacker domain (sbi.co.in.evil.xyz)', () => {
    const result = assessPhishingRisk({ url: 'https://sbi.co.in.evil.xyz/login' })
    assert.ok(result.score >= 75, `expected critical score >= 75, got ${result.score}`)
    assert.equal(result.severity, 'critical')
    assert.ok(result.signals.some((s) => s.code === 'BRAND_IMPERSONATION'))
    assert.ok(result.signals.some((s) => s.code === 'EXCESSIVE_SUBDOMAINS'))
    assert.ok(result.signals.some((s) => s.code === 'SUSPICIOUS_TLD'))
  })
})

// ─────────────────────────────────────────────
// Punycode, homographs & structural URL tricks
// ─────────────────────────────────────────────

describe('assessPhishingRisk — Punycode, entropy, IP-literal & @ tricks', () => {
  it('flags explicit Punycode domains', () => {
    const result = assessPhishingRisk({ url: 'https://xn--sbi-1dd.co.in/login' })
    assert.ok(result.score >= 50)
    assert.ok(result.signals.some((s) => s.code === 'HOMOGRAPH_OR_PUNYCODE'))
  })

  it('flags Unicode homograph impersonation of an Indian target as critical', () => {
    // Cyrillic 'ѕ' (\u0455) + Latin 'bi.co.in'
    const result = assessPhishingRisk({ url: 'https://\u0455bi.co.in' })
    assert.equal(result.severity, 'critical')
    assert.ok(result.signals.some((s) => s.code === 'HOMOGRAPH_OR_PUNYCODE'))
    assert.ok(result.signals.some((s) => s.code === 'BRAND_IMPERSONATION'))
  })

  it('flags high-entropy DGA-style subdomains', () => {
    const result = assessPhishingRisk({ url: 'https://x9k2m8q4z7p1w3v5.example.com/auth' })
    assert.ok(result.metrics.domainEntropy > 3.5)
    assert.ok(result.signals.some((s) => s.code === 'HIGH_DOMAIN_ENTROPY'))
    assert.ok(result.score >= 25)
  })

  it('flags IPv4 and IPv6 literal hosts', () => {
    const ipv4Result = assessPhishingRisk({ url: 'http://192.168.1.50/sbi/kyc' })
    assert.ok(ipv4Result.score >= 50)
    assert.ok(ipv4Result.signals.some((s) => s.code === 'IP_LITERAL_HOST'))
    assert.ok(ipv4Result.signals.some((s) => s.code === 'NON_HTTPS'))

    const ipv6Result = assessPhishingRisk({ url: 'https://[2001:db8::1]/login' })
    assert.ok(ipv6Result.signals.some((s) => s.code === 'IP_LITERAL_HOST'))
  })

  it('flags "@" authority confusion tricks', () => {
    const result = assessPhishingRisk({ url: 'https://sbi.co.in@evil-phish.com/login' })
    assert.ok(result.score >= 55)
    assert.ok(result.signals.some((s) => s.code === 'AT_AUTHORITY_CONFUSION'))
  })

  it('flags known URL shorteners', () => {
    const result = assessPhishingRisk({ url: 'https://bit.ly/3xYzAbC' })
    assert.ok(result.score >= 25)
    assert.ok(result.signals.some((s) => s.code === 'URL_SHORTENER'))
  })
})

// ─────────────────────────────────────────────
// Indian scam message lures
// ─────────────────────────────────────────────

describe('assessPhishingRisk — Indian scam message lures', () => {
  it('flags digital arrest scam messages', () => {
    const result = assessPhishingRisk({
      message:
        'URGENT: You are under digital arrest by Mumbai Police Cyber Cell and CBI for money laundering. Stay on Skype video call immediately or face arrest warrant.',
    })
    assert.ok(result.score >= 50)
    assert.ok(result.severity === 'high' || result.severity === 'critical')
    assert.ok(result.signals.some((s) => s.code === 'SCAM_DIGITAL_ARREST'))
    assert.ok(result.signals.some((s) => s.code === 'SCAM_URGENCY_COERCION'))
  })

  it('flags KYC suspension lure combined with a phishing URL', () => {
    const result = assessPhishingRisk({
      message:
        'Dear customer, your SBI YONO account will be blocked today because KYC is expired. Update immediately at http://sbi-kyc-update.co.in',
    })
    assert.equal(result.severity, 'critical')
    assert.ok(result.score >= 75)
    assert.ok(result.signals.some((s) => s.code === 'SCAM_KYC_SUSPENSION'))
    assert.ok(result.signals.some((s) => s.code === 'BRAND_IMPERSONATION'))
  })

  it('flags OTP / UPI collect / PIN / AnyDesk requests', () => {
    const result = assessPhishingRisk({
      message:
        'To receive your cashback refund, approve the UPI collect request and enter your UPI PIN, or install AnyDesk and share the OTP.',
    })
    assert.ok(result.score >= 45)
    assert.ok(result.signals.some((s) => s.code === 'SCAM_OTP_UPI_PIN'))
  })

  it('flags fake customs parcel seizure scams', () => {
    const result = assessPhishingRisk({
      message:
        'Your FedEx parcel has been detained by Customs Department for contraband. Pay customs clearance fee within 2 hours to avoid legal action.',
    })
    assert.ok(result.score >= 50)
    assert.ok(result.signals.some((s) => s.code === 'SCAM_FAKE_CUSTOMS'))
  })

  it('flags fake electricity disconnection threats', () => {
    const result = assessPhishingRisk({
      message:
        'Dear consumer, your electricity power will be disconnected tonight at 9:30 PM because previous month BESCOM bill not updated. Call electricity officer immediately.',
    })
    assert.ok(result.score >= 50)
    assert.ok(result.signals.some((s) => s.code === 'SCAM_ELECTRICITY_DISCONNECT'))
  })

  it('keeps benign cybersecurity awareness text at low risk', () => {
    const result = assessPhishingRisk({
      message: 'Always verify government links and report cyber fraud through official portals.',
    })
    assert.equal(result.score, 0)
    assert.equal(result.severity, 'low')
    assert.equal(result.signals.length, 0)
  })
})
