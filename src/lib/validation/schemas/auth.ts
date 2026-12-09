/**
 * Authentication validation schemas (Zod v4).
 *
 * All schemas strip unknown keys.
 * String fields have length limits and whitelist patterns.
 * Devanagari is allowed in text fields where appropriate.
 */

import * as z from 'zod'

// ─────────────────────────────────────────────
// Password entropy & pattern strength analysis
// ─────────────────────────────────────────────

export type PasswordStrengthLabel =
  | 'very-weak'
  | 'weak'
  | 'fair'
  | 'strong'
  | 'very-strong'

export interface PasswordStrengthAnalysis {
  /** Shannon-weighted character-pool entropy in bits */
  entropy: number
  /** Effective entropy in bits after pattern, walk, and repetition penalties */
  effectiveEntropy: number
  /** Normalized strength score from 0 to 100 */
  score: number
  /** Strength tier label */
  strength: PasswordStrengthLabel
  /** Detected weakness categories (e.g. 'keyboard_walk', 'repeated_chars') */
  penalties: string[]
  /** True when the password meets minimum effective entropy and pattern checks */
  acceptable: boolean
}

const KEYBOARD_WALK_ROWS: readonly string[] = [
  '1234567890-=',
  'qwertyuiop[]\\',
  "asdfghjkl;'",
  'zxcvbnm,./',
  '!@#$%^&*()_+',
  '1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik,9ol.0p;/',
  'qazwsxedcrfvtgbyhnujmikolp',
  'zaq1xsw2cde3vfr4bgt5nhy6mju7',
]

const COMMON_WEAK_TOKENS: readonly string[] = [
  'password',
  'passw0rd',
  'p@ssword',
  'p@ssw0rd',
  'qwerty',
  'admin',
  'letmein',
  'welcome',
  'iloveyou',
  'monkey',
  'dragon',
  'football',
  'baseball',
  'sunshine',
  'princess',
  'master',
  'shadow',
  'abc123',
  'trustno1',
  'changeme',
  '123456',
]

function getCharacterPoolSize(password: string): number {
  let pool = 0
  if (/[a-z]/.test(password)) pool += 26
  if (/[A-Z]/.test(password)) pool += 26
  if (/[0-9]/.test(password)) pool += 10
  if (/[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/.test(password)) pool += 33
  if (/[^\x00-\x7F]/.test(password)) pool += 64
  if (/\s/.test(password)) pool += 1
  return Math.max(pool, 1)
}

/**
 * Calculate Shannon-weighted character-pool entropy in bits.
 *
 * Pure character-pool entropy (`L * log2(pool)`) overstates passwords with heavy
 * repetition (e.g. `Aaaaaaaaaa1!`), while raw empirical Shannon entropy caps at
 * `L * log2(L)`. Weighting pool entropy by the normalized Shannon efficiency
 * (`H / log2(L)`) yields 0 for single-character repeats and full pool entropy
 * when all characters are distinct.
 */
export function calculatePasswordEntropy(password: string): number {
  if (typeof password !== 'string' || password.length === 0) return 0

  const len = password.length
  const poolSize = getCharacterPoolSize(password)
  if (len === 1) {
    return Math.round(Math.log2(poolSize) * 100) / 100
  }

  const counts = new Map<string, number>()
  for (const ch of password) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1)
  }
  if (counts.size <= 1) return 0

  let shannonPerChar = 0
  for (const count of counts.values()) {
    const p = count / len
    shannonPerChar -= p * Math.log2(p)
  }

  const maxShannon = Math.log2(len)
  const efficiency = maxShannon > 0 ? shannonPerChar / maxShannon : 0
  const poolBits = len * Math.log2(poolSize)
  return Math.round(poolBits * efficiency * 100) / 100
}

function markWalkIndices(lower: string, covered: boolean[]): number {
  let spans = 0
  for (const row of KEYBOARD_WALK_ROWS) {
    const rev = row.split('').reverse().join('')
    for (const seq of [row, rev]) {
      for (let i = 0; i <= lower.length - 4; i++) {
        // Skip substrings already fully covered at this start index
        const sub4 = lower.slice(i, i + 4)
        if (!seq.includes(sub4)) continue

        let end = i + 4
        while (end < lower.length && seq.includes(lower.slice(i, end + 1))) {
          end++
        }
        let newlyCovered = false
        for (let k = i; k < end; k++) {
          if (!covered[k]) newlyCovered = true
          covered[k] = true
        }
        if (newlyCovered) spans++
        i = end - 1
      }
    }
  }
  return spans
}

function markSequentialIndices(lower: string, covered: boolean[]): number {
  let spans = 0
  let i = 0
  while (i < lower.length - 3) {
    const c0 = lower.charCodeAt(i)
    const c1 = lower.charCodeAt(i + 1)
    const diff = c1 - c0
    const isAlnum = (code: number) =>
      (code >= 48 && code <= 57) || (code >= 97 && code <= 122)

    if ((diff === 1 || diff === -1) && isAlnum(c0) && isAlnum(c1)) {
      let end = i + 2
      while (
        end < lower.length &&
        isAlnum(lower.charCodeAt(end)) &&
        lower.charCodeAt(end) - lower.charCodeAt(end - 1) === diff
      ) {
        end++
      }
      if (end - i >= 4) {
        let newlyCovered = false
        for (let k = i; k < end; k++) {
          if (!covered[k]) newlyCovered = true
          covered[k] = true
        }
        if (newlyCovered) spans++
        i = end
        continue
      }
    }
    i++
  }
  return spans
}

/**
 * Analyze password strength using entropy plus penalties for keyboard walks,
 * sequential runs, repeated characters/chunks, and common dictionary patterns.
 */
export function analyzePasswordStrength(
  password: string
): PasswordStrengthAnalysis {
  if (typeof password !== 'string' || password.length === 0) {
    return {
      entropy: 0,
      effectiveEntropy: 0,
      score: 0,
      strength: 'very-weak',
      penalties: ['empty'],
      acceptable: false,
    }
  }

  const entropy = calculatePasswordEntropy(password)
  const lower = password.toLowerCase()
  const penalties: string[] = []
  let totalPenalty = 0

  const covered = new Array<boolean>(password.length).fill(false)

  // 1. Keyboard walks (4+ chars along QWERTY rows / diagonals, forward or reverse)
  const walkSpans = markWalkIndices(lower, covered)
  if (walkSpans > 0) {
    penalties.push('keyboard_walk')
    const walkCount = covered.filter(Boolean).length
    totalPenalty += walkSpans * 15 + Math.max(0, walkCount - 4) * 4
  }

  // 2. Sequential alphanumeric runs (4+ chars, e.g. abcd, 1234, 9876)
  const prevCoveredCount = covered.filter(Boolean).length
  const seqSpans = markSequentialIndices(lower, covered)
  const newSeqChars = covered.filter(Boolean).length - prevCoveredCount
  if (seqSpans > 0) {
    penalties.push('sequential_chars')
    if (newSeqChars > 0) {
      totalPenalty += seqSpans * 15 + Math.max(0, newSeqChars - 4) * 4
    }
  }

  // 3. Repeated characters (3+ consecutive identical) or repeated multi-char chunks
  const hasConsecutiveRepeat = /(.)\1{2,}/.test(password)
  const hasChunkRepeat = /(.{2,})\1{2,}|(.{3,})\2+/.test(lower)
  if (hasConsecutiveRepeat || hasChunkRepeat) {
    penalties.push('repeated_chars')
    totalPenalty += hasConsecutiveRepeat ? 22 : 18
  }

  // 4. Common weak password substrings
  let commonHits = 0
  let commonChars = 0
  for (const token of COMMON_WEAK_TOKENS) {
    if (lower.includes(token)) {
      commonHits++
      commonChars += token.length
    }
  }
  if (commonHits > 0) {
    penalties.push('common_pattern')
    const coverageRatio = Math.min(1, commonChars / password.length)
    totalPenalty += commonHits * 20 + Math.round(coverageRatio * 20)
  }

  const effectiveEntropy = Math.max(
    0,
    Math.round((entropy - totalPenalty) * 100) / 100
  )
  const score = Math.min(100, Math.max(0, Math.round(effectiveEntropy)))

  let strength: PasswordStrengthLabel = 'very-weak'
  if (effectiveEntropy >= 80) strength = 'very-strong'
  else if (effectiveEntropy >= 60) strength = 'strong'
  else if (effectiveEntropy >= 45) strength = 'fair'
  else if (effectiveEntropy >= 28) strength = 'weak'

  const coveredChars = covered.filter(Boolean).length
  const dominatedByPatterns =
    password.length > 0 && coveredChars / password.length > 0.6
  const acceptable = effectiveEntropy >= 50 && !dominatedByPatterns

  return {
    entropy,
    effectiveEntropy,
    score,
    strength,
    penalties,
    acceptable,
  }
}

// ─────────────────────────────────────────────
// Password policy
// ─────────────────────────────────────────────

/**
 * Strong password: min 12, max 128 chars, at least one each of:
 * uppercase, lowercase, digit, special character. No spaces.
 * Must also pass entropy and anti-pattern checks.
 */
export const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must be at most 128 characters')
  .refine((v) => !/\s/.test(v), { message: 'Password must not contain spaces' })
  .refine((v) => /[A-Z]/.test(v), {
    message: 'Password must contain at least one uppercase letter',
  })
  .refine((v) => /[a-z]/.test(v), {
    message: 'Password must contain at least one lowercase letter',
  })
  .refine((v) => /[0-9]/.test(v), {
    message: 'Password must contain at least one digit',
  })
  .refine((v) => /[^A-Za-z0-9]/.test(v), {
    message: 'Password must contain at least one special character',
  })
  .refine((v) => analyzePasswordStrength(v).acceptable, {
    message:
      'Password is too predictable (avoid keyboard walks, repeated characters, or common patterns)',
  })

// ─────────────────────────────────────────────
// Username policy
// ─────────────────────────────────────────────

/**
 * Username: 3-30 chars, alphanumeric + underscore + hyphen.
 * No leading or trailing underscore/hyphen.
 */
const usernamePattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,28}[a-zA-Z0-9]$|^[a-zA-Z0-9]{3}$/

export const usernameSchema = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be at most 30 characters')
  .refine((v) => usernamePattern.test(v), {
    message:
      'Username must be 3-30 characters, using only letters, numbers, hyphens, and underscores. Cannot start or end with a special character.',
  })
  .transform((v) => v.toLowerCase().trim())

// ─────────────────────────────────────────────
// Email policy
// ─────────────────────────────────────────────

export const emailSchema = z
  .string()
  .email('Must be a valid email address')
  .max(255, 'Email must be at most 255 characters')
  .transform((v) => v.toLowerCase().trim())

// ─────────────────────────────────────────────
// Auth schemas
// ─────────────────────────────────────────────

export const registerSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    consent: z.literal(true, { error: 'Please accept the privacy notice and terms.' }),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .strip()

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strip()

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strip()

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Reset token is required').max(512),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .strip()

export const verifyEmailSchema = z
  .object({
    token: z.string().min(1, 'Verification token is required').max(512),
  })
  .strip()

// ─────────────────────────────────────────────
// Exported types
// ─────────────────────────────────────────────

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>
