/**
 * India-aware PII and contact-info content filter.
 *
 * Purpose: prevent community posts from leaking personal contact
 * details (phone numbers, emails, UPI IDs, Aadhaar, PAN, etc.)
 * and from becoming a channel for scammers to promote their reach
 * (URLs, WhatsApp/Telegram invites).
 *
 * Pipeline:
 *   normalizeText(text)           — base normalization (Indic digits, zero-width, NFKC)
 *   normalizeForPatternMatch(text) — further: leet-speak, dot/at decoding (for email/UPI)
 *
 * Numeric patterns (phone, card, Aadhaar, PAN, IFSC) run against normalizeText output
 * so digits are preserved. Text-based patterns (email, UPI, URL, WhatsApp) run against
 * the fully-normalized output.
 *
 * IMPORTANT: This is a server-side filter. Any client-side check is cosmetic only.
 */

// ─────────────────────────────────────────────
// Indic digit map
// ─────────────────────────────────────────────

/**
 * Map of Devanagari and other Indic numerals to ASCII digits.
 * Covers: Devanagari, Bengali, Gujarati, Gurmukhi, Tamil, Telugu,
 * Kannada, Malayalam, Odia.
 */
const INDIC_DIGIT_MAP: Record<string, string> = {
  // Devanagari
  '\u0966': '0', '\u0967': '1', '\u0968': '2', '\u0969': '3',
  '\u096A': '4', '\u096B': '5', '\u096C': '6', '\u096D': '7',
  '\u096E': '8', '\u096F': '9',
  // Bengali
  '\u09E6': '0', '\u09E7': '1', '\u09E8': '2', '\u09E9': '3',
  '\u09EA': '4', '\u09EB': '5', '\u09EC': '6', '\u09ED': '7',
  '\u09EE': '8', '\u09EF': '9',
  // Gujarati
  '\u0AE6': '0', '\u0AE7': '1', '\u0AE8': '2', '\u0AE9': '3',
  '\u0AEA': '4', '\u0AEB': '5', '\u0AEC': '6', '\u0AED': '7',
  '\u0AEE': '8', '\u0AEF': '9',
  // Gurmukhi
  '\u0A66': '0', '\u0A67': '1', '\u0A68': '2', '\u0A69': '3',
  '\u0A6A': '4', '\u0A6B': '5', '\u0A6C': '6', '\u0A6D': '7',
  '\u0A6E': '8', '\u0A6F': '9',
  // Tamil
  '\u0BE6': '0', '\u0BE7': '1', '\u0BE8': '2', '\u0BE9': '3',
  '\u0BEA': '4', '\u0BEB': '5', '\u0BEC': '6', '\u0BED': '7',
  '\u0BEE': '8', '\u0BEF': '9',
  // Telugu
  '\u0C66': '0', '\u0C67': '1', '\u0C68': '2', '\u0C69': '3',
  '\u0C6A': '4', '\u0C6B': '5', '\u0C6C': '6', '\u0C6D': '7',
  '\u0C6E': '8', '\u0C6F': '9',
  // Kannada
  '\u0CE6': '0', '\u0CE7': '1', '\u0CE8': '2', '\u0CE9': '3',
  '\u0CEA': '4', '\u0CEB': '5', '\u0CEC': '6', '\u0CED': '7',
  '\u0CEE': '8', '\u0CEF': '9',
  // Malayalam
  '\u0D66': '0', '\u0D67': '1', '\u0D68': '2', '\u0D69': '3',
  '\u0D6A': '4', '\u0D6B': '5', '\u0D6C': '6', '\u0D6D': '7',
  '\u0D6E': '8', '\u0D6F': '9',
  // Odia
  '\u0B66': '0', '\u0B67': '1', '\u0B68': '2', '\u0B69': '3',
  '\u0B6A': '4', '\u0B6B': '5', '\u0B6C': '6', '\u0B6D': '7',
  '\u0B6E': '8', '\u0B6F': '9',
}

// Regex matching all Indic digit code points
const INDIC_DIGIT_REGEX =
  /[\u0966-\u096F\u09E6-\u09EF\u0AE6-\u0AEF\u0A66-\u0A6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F\u0B66-\u0B6F]/g

/** Zero-width and invisible characters to strip */
const ZERO_WIDTH_REGEX = /[\u200B\u200C\u200D\uFEFF\u00AD\u2060]/g

// ─────────────────────────────────────────────
// Normalization — two stages
// ─────────────────────────────────────────────

/**
 * Stage 1 — base normalization.
 * This preserves ASCII digits so numeric patterns still work.
 *
 * Steps:
 * 1. Unicode NFKC
 * 2. Lowercase
 * 3. Strip zero-width / invisible characters
 * 4. Convert Indic numerals to ASCII digits
 * 5. Collapse multiple spaces
 */
export function normalizeText(text: string): string {
  // 1. NFKC
  let t = text.normalize('NFKC')

  // 2. Lowercase
  t = t.toLowerCase()

  // 3. Strip zero-width chars
  t = t.replace(ZERO_WIDTH_REGEX, '')

  // 4. Convert Indic numerals to ASCII digits
  t = t.replace(INDIC_DIGIT_REGEX, (ch) => INDIC_DIGIT_MAP[ch] ?? ch)

  // 5. Decode unambiguous bracket/paren obfuscations
  // (These forms are never legitimate text, so decode in base normalization)
  t = t
    .replace(/\[dot\]/g, '.')
    .replace(/\(dot\)/g, '.')
    .replace(/\[at\]/g, '@')
    .replace(/\(at\)/g, '@')

  // 6. Collapse spaces
  t = t.replace(/\s+/g, ' ').trim()

  return t
}

/**
 * Stage 2 — further normalization for text-pattern matching (email, UPI, etc.).
 * Applies leet-speak substitution on non-digit characters and decodes
 * obfuscated separators.
 *
 * NOTE: Do NOT use this output for numeric patterns — digits are converted to letters.
 */
function normalizeForTextPatterns(text: string): string {
  // Start from base-normalized text
  let t = normalizeText(text)

  // Leet-speak substitutions (only $ → s; do NOT convert @ as it's the email separator)
  t = t.replace(/\$/g, 's')

  // Decode obfuscated separators — space-surrounded "at" and "dot" words
  // (Bracket/paren forms are already decoded in normalizeText)
  t = t
    .replace(/\s+dot\s+/g, '.')
    .replace(/\s+at\s+/g, '@')

  // Collapse spaces again after substitutions
  t = t.replace(/\s+/g, ' ').trim()

  return t
}

// ─────────────────────────────────────────────
// Block patterns
// ─────────────────────────────────────────────

interface BlockPattern {
  /** i18n reason key */
  reason: string
  /** Pattern tested against normalized text */
  pattern: RegExp
  /**
   * Which normalization stage to use:
   * - 'base'  → normalizeText (digits preserved) — for numeric patterns
   * - 'text'  → normalizeForTextPatterns — for email, UPI, etc.
   */
  stage: 'base' | 'text'
}

const BLOCK_PATTERNS: BlockPattern[] = [
  // ── Aadhaar-like 12-digit number ─────────────────────────────────────
  // Must come before generic phone/card to get the correct reason code.
  // Groups of 4 digits optionally separated by spaces; matches exactly 12 digits
  {
    reason: 'content.filter.aadhaar',
    stage: 'base',
    pattern:
      /\b\d{4}\s?\d{4}\s?\d{4}\b/,
  },

  // ── Card-like number (13-19 consecutive digits) ───────────────────────
  // Must come before generic phone pattern
  {
    reason: 'content.filter.card',
    stage: 'base',
    pattern:
      /\b\d{13,19}\b/,
  },

  // ── Indian mobile number ──────────────────────────────────────────────
  // 10 digits starting 6-9, optional +91/91/0 prefix
  // May have spaces, dots, or dashes between digit groups
  {
    reason: 'content.filter.phone',
    stage: 'base',
    pattern:
      /(?:(?:\+91|91|0)[\s.\-]?)?[6-9]\d[\s.\-]?\d{4}[\s.\-]?\d{4}/,
  },

  // ── Generic phone heuristic (7+ digits with separators) ──────────────
  {
    reason: 'content.filter.phone',
    stage: 'base',
    pattern:
      /\+?[0-9](?:[0-9][\s.\-]?){6,}[0-9]/,
  },

  // ── PAN card ─────────────────────────────────────────────────────────
  // Format (after lowercase): aaaaa9999a (5 letters, 4 digits, 1 letter)
  {
    reason: 'content.filter.pan',
    stage: 'base',
    pattern:
      /\b[a-z]{5}[0-9]{4}[a-z]{1}\b/,
  },

  // ── IFSC code ────────────────────────────────────────────────────────
  // Format (after lowercase): 4 letters + '0' + 6 alphanumeric chars
  {
    reason: 'content.filter.ifsc',
    stage: 'base',
    pattern:
      /\b[a-z]{4}0[a-z0-9]{6}\b/,
  },

  // ── Email address ────────────────────────────────────────────────────
  // Must come before bare-domain URL so "user@example.com" gets reason=email not url
  {
    reason: 'content.filter.email',
    stage: 'text',
    pattern:
      /[a-z0-9._%+\-]{1,64}@[a-z0-9.\-]{1,255}\.[a-z]{2,}/,
  },

  // ── UPI ID ───────────────────────────────────────────────────────────
  // handle@bankname — runs against text-normalized output
  // Note: UPI IDs also match the email pattern; they share reason 'content.filter.upi'
  // only when the @bank suffix is a known UPI handle.
  {
    reason: 'content.filter.upi',
    stage: 'text',
    pattern:
      /[a-z0-9.\-_]{3,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|paytm|upi|ibl|axl|waicici|wahdfcbank|pingpay|apl|bhim|freecharge|mobikwik|jiomoney|airtel|kotak|hsbc|indus|rbl|bob|barodampay|centralbank|idfcbank|dbs|allbank|aubank|equitas|esaf|yes|payzapp|amazonpay|gpay|phonepe)/,
  },

  // ── WhatsApp / Telegram invite links and handles ─────────────────────
  // Must come before generic URL patterns that would match these domains
  {
    reason: 'content.filter.messaging',
    stage: 'base',
    pattern:
      /(?:chat\.whatsapp\.com|wa\.me|t\.me|telegram\.me|telegram\.dog)(?:\/[^\s]*)?/,
  },
  // Telegram @handle (at least 5 chars after @)
  {
    reason: 'content.filter.messaging',
    stage: 'base',
    pattern:
      /(?:^|\s)@[a-z0-9_]{5,}/,
  },

  // ── URL ──────────────────────────────────────────────────────────────
  // http/https/hxxp
  {
    reason: 'content.filter.url',
    stage: 'base',
    pattern:
      /(?:https?|hxxps?):\/\/[^\s]{2,}/,
  },
  // www. prefix
  {
    reason: 'content.filter.url',
    stage: 'base',
    pattern:
      /\bwww\.[a-z0-9\-]{1,63}\.[a-z]{2,}(?:\/[^\s]*)?\b/,
  },
  // Common URL shorteners
  {
    reason: 'content.filter.url',
    stage: 'base',
    pattern:
      /\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|short\.link|rebrand\.ly|cutt\.ly)[/\\][^\s]+/,
  },
  // Bare domain with common TLDs
  {
    reason: 'content.filter.url',
    stage: 'text',
    pattern:
      /\b[a-z0-9\-]{2,63}\.(?:com|net|org|in|co\.in|gov\.in|io|info|biz|xyz|app|store)\b/,
  },
]

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

export interface FilterResult {
  /** true = text is clean; false = PII or contact info detected */
  clean: boolean
  /** i18n key for the reason, e.g. "content.filter.phone" */
  reason?: string
  /** Which field triggered the block (optional, supplied by caller) */
  field?: string
}

/**
 * Filter text for PII and contact-info patterns.
 *
 * Returns `{ clean: true }` if no patterns match.
 * Returns `{ clean: false, reason }` on first match.
 *
 * @param text  - Raw user-supplied text
 * @param field - Optional field name for the result (e.g. "story")
 */
export function filterContent(text: string, field?: string): FilterResult {
  if (!text || typeof text !== 'string') {
    return { clean: true }
  }

  // Pre-compute both normalized forms once
  const baseNorm = normalizeText(text)
  const textNorm = normalizeForTextPatterns(text)

  if (containsSpelledIndianMobile(textNorm)) {
    return { clean: false, reason: 'content.filter.phone', field }
  }

  for (const { pattern, reason, stage } of BLOCK_PATTERNS) {
    const target = stage === 'base' ? baseNorm : textNorm
    if (pattern.test(target)) {
      return { clean: false, reason, field }
    }
  }

  return { clean: true }
}

const NUMBER_WORDS: Record<string, string> = {
  zero: '0', oh: '0', shunya: '0', shoonya: '0', शून्य: '0',
  one: '1', ek: '1', एक: '1',
  two: '2', do: '2', दो: '2',
  three: '3', teen: '3', तीन: '3',
  four: '4', char: '4', chaar: '4', चार: '4',
  five: '5', paanch: '5', panch: '5', पाँच: '5', पांच: '5',
  six: '6', chhe: '6', che: '6', छ: '6', छह: '6', छः: '6',
  seven: '7', saat: '7', sat: '7', सात: '7',
  eight: '8', aath: '8', आठ: '8',
  nine: '9', nau: '9', नव: '9', नौ: '9',
}

function containsSpelledIndianMobile(text: string): boolean {
  const tokens = text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
  let run = ''
  const hasMobile = (digits: string) => /[6-9]\d{9}/.test(digits)
  for (const token of tokens) {
    const digit = NUMBER_WORDS[token]
    if (digit === undefined) {
      if (hasMobile(run)) return true
      run = ''
    } else {
      run += digit
    }
  }
  return hasMobile(run)
}

/**
 * Filter multiple fields at once.
 * Returns the first failing field's result, or clean if all pass.
 */
export function filterFields(
  fields: Record<string, string>
): FilterResult {
  for (const [fieldName, value] of Object.entries(fields)) {
    const result = filterContent(value, fieldName)
    if (!result.clean) return result
  }
  return { clean: true }
}
