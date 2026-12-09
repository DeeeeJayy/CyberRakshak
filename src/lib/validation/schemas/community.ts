/**
 * Community validation schemas (Zod v4).
 *
 * All schemas strip unknown keys.
 * Text fields allow Unicode letters including Devanagari (\\p{L}).
 * PII hint is noted in displayName / where but actual PII blocking
 * happens in the content filter (src/lib/content-filter/index.ts).
 */

import * as z from 'zod'

// Import Prisma-generated enums as plain string enums for Zod
// We use z.enum() with literal tuples to avoid runtime Prisma client dependency
// in pure validation code. Keep in sync with prisma/schema.prisma.

export const ScamCategoryValues = [
  'UPI_PAYMENT_FRAUD',
  'DIGITAL_ARREST',
  'KYC_BANK_UPDATE',
  'OTP_FRAUD',
  'FAKE_JOB',
  'INVESTMENT_SCAM',
  'LOAN_APP_HARASSMENT',
  'SEXTORTION',
  'SIM_SWAP',
  'COURIER_PARCEL',
  'FAKE_CUSTOMER_CARE',
  'PHISHING_SMS_WHATSAPP',
  'QR_CODE_SCAM',
  'SOCIAL_MEDIA_IMPERSONATION',
  'OTHER',
  'PERSONAL_DATA_REQUEST',
] as const

export const ReactionTypeValues = [
  'SHIELD',
  'FIRE',
  'IDEA',
  'SUPPORT',
] as const

export const ActionTypeValues = [
  'ENABLED_2FA',
  'REPORTED_SCAM',
  'REPORTED_SANCHAR_SAATHI',
  'REPORTED_1930',
  'FROZE_PAYMENT_METHOD',
  'UPDATED_PASSWORD',
  'BLOCKED_SUSPICIOUS_SENDER',
  'WARNED_FAMILY',
  'SET_UPI_LIMIT',
  'CHECKED_LINK',
  'ASKED_DATA_PURPOSE',
  'DECLINED_OPTIONAL_DATA',
  'REQUESTED_PRINTED_RECEIPT',
] as const

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

/**
 * A string field that:
 * - Strips surrounding whitespace
 * - Rejects objects and arrays (Zod handles this by requiring string type)
 * - Allows Unicode letters including Devanagari
 */
function unicodeTextField(min: number, max: number, label: string) {
  return z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`)
}

// ─────────────────────────────────────────────
// Post schema
// ─────────────────────────────────────────────

export const createPostSchema = z
  .object({
    /**
     * Display name shown on the post.
     * Max 50 chars. Should NOT contain phone/email (hint only — enforcement
     * is in the content filter).
     */
    displayName: z.string().trim().max(50).optional(),

    /**
     * Location/platform where the scam occurred.
     * E.g. "WhatsApp", "Bengaluru", "HDFC bank SMS"
     */
    where: z.string().trim().max(100).optional(),

    /** Scam category from the allowed enum */
    category: z.enum(ScamCategoryValues, {
      error: 'Invalid scam category',
    }).default('OTHER'),

    /** The member's message, up to 2000 characters. */
    story: unicodeTextField(1, 2000, 'Post message'),

    /** Optional context for older safety-story posts. */
    actionTaken: z.string().trim().max(500).optional().default(''),

    imageId: z.string().regex(/^[a-f0-9-]{36}$/i).optional(),
    imageAlt: z.string().trim().max(160).optional(),

    /** Supported interface language */
    language: z.enum(['en', 'hi']).default('en'),
  })
  .strip()
  .superRefine((value, ctx) => {
    if (value.imageId && !value.imageAlt?.trim()) {
      ctx.addIssue({ code: 'custom', path: ['imageAlt'], message: 'Describe the image for accessibility.' })
    }
  })

export const reactionSchema = z
  .object({
    /** cuid() of the post */
    postId: z.string().min(1, 'Post ID is required'),

    /** Reaction type */
    type: z.enum(ReactionTypeValues, {
      error: 'Invalid reaction type',
    }),
  })
  .strip()

export const postShareSchema = z
  .object({ postId: z.string().min(8).max(64) })
  .strip()

export const createActionSchema = z.object({
  type: z.enum(ActionTypeValues),
}).strip()

export const communityCaseSchema = z.object({
  postId: z.string().min(1).max(64),
  type: z.enum(['REPORT', 'APPEAL']),
  reason: z.enum(['SPAM', 'PERSONAL_INFORMATION', 'HARASSMENT', 'MISLEADING', 'OTHER', 'DISAGREE_DECISION', 'MISSING_CONTEXT']),
  details: z.string().max(1000).transform((value) => value.trim()).optional(),
}).strip()

export const communityCaseDecisionSchema = z.object({
  caseId: z.string().min(1).max(64),
  status: z.enum(['DISMISSED', 'ACTIONED']),
  decisionNote: z.string().min(8).max(500).transform((value) => value.trim()),
}).strip()

// ─────────────────────────────────────────────
// Exported types
// ─────────────────────────────────────────────

export type CreatePostInput = z.infer<typeof createPostSchema>
export type ReactionInput = z.infer<typeof reactionSchema>
export type CreateActionInput = z.infer<typeof createActionSchema>
