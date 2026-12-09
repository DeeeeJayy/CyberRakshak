/**
 * Tests for src/lib/content-filter/index.ts
 *
 * Uses Node.js built-in test runner (node:test).
 * Run with: npx tsx --test tests/content-filter.test.ts
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { filterContent, normalizeText } from '../src/lib/content-filter/index'

// ─────────────────────────────────────────────
// Normalization
// ─────────────────────────────────────────────

describe('normalizeText', () => {
  it('converts Devanagari numerals to ASCII digits', () => {
    assert.equal(normalizeText('०१२३४५६७८९'), '0123456789')
  })

  it('strips zero-width characters', () => {
    const withZW = 'hel\u200Blo'
    assert.equal(normalizeText(withZW), 'hello')
  })

  it('applies NFKC normalization', () => {
    // ﬁ (U+FB01 LATIN SMALL LIGATURE FI) → fi
    const result = normalizeText('\uFB01nd')
    assert.equal(result, 'find')
  })

  it('de-leet-speaks @ and $ substitutions via filterContent', () => {
    // Email with literal @ should still be caught (@ → a doesn't apply to actual @)
    // The email pattern uses text-normalized form; a real email with @ gets caught
    const result = filterContent('contact user@example.com now')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.email')
  })

  it('decodes [dot] and [at] obfuscations', () => {
    const result = normalizeText('user[at]gmail[dot]com')
    assert.equal(result, 'user@gmail.com')
  })

  it('decodes (dot) and (at) obfuscations', () => {
    const result = normalizeText('user(at)yahoo(dot)co(dot)in')
    assert.equal(result, 'user@yahoo.co.in')
  })

  it('decodes bare "dot" and "at" words (space-separated)', () => {
    // "user at gmail dot com" → after \s+at\s+ → @, \s+dot\s+ → .
    // filterContent uses text-normalized form for the email pattern
    const result = filterContent('user at gmail dot com')
    assert.equal(result.clean, false)
  })

  it('collapses multiple spaces', () => {
    assert.equal(normalizeText('hello   world'), 'hello world')
  })
})

// ─────────────────────────────────────────────
// Phone number detection
// ─────────────────────────────────────────────

describe('filterContent — phone numbers', () => {
  it('blocks a plain 10-digit Indian mobile number', () => {
    const result = filterContent('Call me on 9876543210 for details')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.phone')
  })

  it('blocks a number with +91 prefix', () => {
    const result = filterContent('Contact: +91 98765 43210')
    assert.equal(result.clean, false)
  })

  it('blocks a number with 0 STD prefix', () => {
    const result = filterContent('Dial 0 98765 43210')
    assert.equal(result.clean, false)
  })

  it('blocks a spaced number', () => {
    const result = filterContent('Ring at 987-654-3210')
    assert.equal(result.clean, false)
  })

  it('blocks a ten-digit mobile number written as English number words', () => {
    const result = filterContent('call me on six seven eight nine one two three four five six')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.phone')
  })

  it('blocks a mobile number written as Hindi number words', () => {
    const result = filterContent('मेरा नंबर छह सात आठ नौ एक दो तीन चार पाँच छह है')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.phone')
  })

  it('does not block a random 5-digit number', () => {
    const result = filterContent('The PIN is 12345')
    assert.equal(result.clean, true)
  })
})

// ─────────────────────────────────────────────
// Email detection
// ─────────────────────────────────────────────

describe('filterContent — email', () => {
  it('blocks a plain email address', () => {
    const result = filterContent('Send to user@example.com please')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.email')
  })

  it('blocks an obfuscated email (after normalization)', () => {
    // "user at gmail dot com" → "user@gmail.com" after normalizeText
    const result = filterContent('user at gmail dot com')
    assert.equal(result.clean, false)
  })
})

// ─────────────────────────────────────────────
// URL detection
// ─────────────────────────────────────────────

describe('filterContent — URL', () => {
  it('blocks an https URL', () => {
    const result = filterContent('Visit https://scam-site.com now')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.url')
  })

  it('blocks an http URL', () => {
    const result = filterContent('Go to http://malware.net/payload')
    assert.equal(result.clean, false)
  })

  it('blocks a hxxp URL (obfuscated scheme)', () => {
    const result = filterContent('hxxps://phishing.in/login')
    assert.equal(result.clean, false)
  })

  it('blocks a bit.ly shortener', () => {
    const result = filterContent('Click bit.ly/abc123 to win')
    assert.equal(result.clean, false)
  })

  it('blocks a www. domain', () => {
    const result = filterContent('Go to www.scammer.com for offer')
    assert.equal(result.clean, false)
  })
})

// ─────────────────────────────────────────────
// UPI ID detection
// ─────────────────────────────────────────────

describe('filterContent — UPI ID', () => {
  it('blocks a paytm UPI ID', () => {
    const result = filterContent('Send money to 9876543210@paytm please')
    assert.equal(result.clean, false)
    // May fire phone or upi reason depending on pattern order — both are correct
  })

  it('blocks a okicici UPI ID', () => {
    const result = filterContent('Pay at user@okicici to confirm')
    assert.equal(result.clean, false)
  })

  it('blocks an alphabetic UPI handle', () => {
    const result = filterContent('Transfer to rajesh.kumar@gpay now')
    assert.equal(result.clean, false)
  })
})

// ─────────────────────────────────────────────
// Aadhaar detection
// ─────────────────────────────────────────────

describe('filterContent — Aadhaar', () => {
  it('blocks 12 consecutive digits with a valid Verhoeff checksum (Aadhaar)', () => {
    // 234567890124 passes UIDAI Verhoeff D5 checksum (unlike dummy 123456789012)
    const result = filterContent('My Aadhaar is 2345 6789 0124')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.aadhaar')
  })

  it('blocks 12 Verhoeff-valid digits without spaces', () => {
    const result = filterContent('Number: 234567890124 was used')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.aadhaar')
  })
})

// ─────────────────────────────────────────────
// PAN detection
// ─────────────────────────────────────────────

describe('filterContent — PAN', () => {
  it('blocks a valid PAN pattern', () => {
    // PAN: 5 letters + 4 digits + 1 letter (after normalize → lowercase)
    const result = filterContent('PAN card ABCDE1234F was submitted')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.pan')
  })
})

// ─────────────────────────────────────────────
// Card number detection
// ─────────────────────────────────────────────

describe('filterContent — card number', () => {
  it('blocks a 16-digit Luhn-valid card number', () => {
    const result = filterContent('Card number 4111111111111111 was used')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.card')
  })

  it('blocks a 13-digit Luhn-valid card number', () => {
    // 4222222222222 passes Luhn mod-10 (unlike dummy 4111111111111)
    const result = filterContent('4222222222222 is the card')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.card')
  })
})

// ─────────────────────────────────────────────
// IFSC detection
// ─────────────────────────────────────────────

describe('filterContent — IFSC', () => {
  it('blocks a valid IFSC code', () => {
    // IFSC: 4 letters + 0 + 6 alphanumeric (after normalize → lowercase)
    const result = filterContent('Transfer to HDFC0001234 immediately')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.ifsc')
  })
})

// ─────────────────────────────────────────────
// WhatsApp / Telegram
// ─────────────────────────────────────────────

describe('filterContent — WhatsApp / Telegram', () => {
  it('blocks a WhatsApp invite link', () => {
    const result = filterContent('Join chat.whatsapp.com/AbCdEfGhIj group')
    assert.equal(result.clean, false)
    assert.equal(result.reason, 'content.filter.messaging')
  })

  it('blocks a Telegram invite link', () => {
    const result = filterContent('Join us on t.me/scamchannel')
    assert.equal(result.clean, false)
  })

  it('blocks a wa.me link', () => {
    const result = filterContent('Chat wa.me/919876543210 for details')
    assert.equal(result.clean, false)
  })
})

// ─────────────────────────────────────────────
// Clean content passes through
// ─────────────────────────────────────────────

describe('filterContent — clean content', () => {
  it('allows a normal scam story without contact info', () => {
    const result = filterContent(
      'Someone called me pretending to be from SBI. They asked for my OTP. I refused and disconnected. I reported it to the bank.'
    )
    assert.equal(result.clean, true)
  })

  it('allows a story with Devanagari text', () => {
    const result = filterContent(
      'मुझे एक फोन आया। मैंने कोई जानकारी नहीं दी और फोन काट दिया।'
    )
    assert.equal(result.clean, true)
  })
})
