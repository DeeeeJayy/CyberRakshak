/**
 * Trust score engine — server-side only, cannot be bypassed from the frontend.
 *
 * Trust scores live in the User record (trustScore field).
 * Range: 0 (minimum) — 1000 (maximum). Default: 100.
 *
 * Low trust (< 50):
 * - Reduced feed visibility (post status defaults to LIMITED)
 * - Limited actions: only 1 post per day regardless of postCreate rate limit
 */

import { prisma } from '@/lib/db/prisma'
import {
  computeSimHash64,
  hammingDistance64,
  isNearDuplicateCampaign,
  DEFAULT_SIMHASH_THRESHOLD,
  type NearDuplicateCampaignResult,
} from './simhash'

export {
  computeSimHash64,
  hammingDistance64,
  isNearDuplicateCampaign,
  DEFAULT_SIMHASH_THRESHOLD,
  type NearDuplicateCampaignResult,
}

// ─────────────────────────────────────────────
// Event definitions
// ─────────────────────────────────────────────

export type TrustEvent =
  | { type: 'POST_APPROVED';          weight: 10 }
  | { type: 'POST_REJECTED';          weight: -15 }
  | { type: 'POST_REMOVED';           weight: -20 }
  | { type: 'REACTION_GIVEN';         weight: 1 }
  | { type: 'ACTION_RECORDED';        weight: 2 }
  | { type: 'RATE_LIMIT_HIT';         weight: -5 }
  | { type: 'LOGIN_SUCCESS';          weight: 0 }
  | { type: 'AWARENESS_COMPLETED';    weight: 5 }
  | { type: 'CAMPAIGN_SPAM_DETECTED'; weight: -25 }

/** Canonical event with its declared weight */
export type TrustEventType = TrustEvent['type']

/** Weight map — source of truth, keeps engine and types in sync */
export const TRUST_EVENT_WEIGHTS: Record<TrustEventType, number> = {
  POST_APPROVED: 10,
  POST_REJECTED: -15,
  POST_REMOVED: -20,
  REACTION_GIVEN: 1,
  ACTION_RECORDED: 2,
  RATE_LIMIT_HIT: -5,
  LOGIN_SUCCESS: 0,
  AWARENESS_COMPLETED: 5,
  CAMPAIGN_SPAM_DETECTED: -25,
}

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────

export const TRUST_MIN = 0
export const TRUST_MAX = 1000
export const TRUST_DEFAULT = 100
export const TRUST_LOW_THRESHOLD = 50

// ─────────────────────────────────────────────
// Trust level classification
// ─────────────────────────────────────────────

export type TrustLevel = 'low' | 'medium' | 'high'

/**
 * Classify a numeric score into a trust level.
 * - low:    0 – 49   (reduced visibility, limited posts)
 * - medium: 50 – 299 (normal access)
 * - high:   300+     (trusted contributor)
 */
export function getTrustLevel(score: number): TrustLevel {
  if (score < TRUST_LOW_THRESHOLD) return 'low'
  if (score < 300) return 'medium'
  return 'high'
}

// ─────────────────────────────────────────────
// Database update
// ─────────────────────────────────────────────

/**
 * Apply a trust event to a user's trust score in the database.
 *
 * - Reads current score, applies weight, clamps to [0, 1000], and writes back.
 * - Uses a Prisma transaction to prevent race conditions from concurrent events.
 * - Silently no-ops if the user does not exist (defensive — callers should validate).
 */
export async function applyTrustEvent(
  userId: string,
  event: TrustEvent
): Promise<void> {
  const weight = TRUST_EVENT_WEIGHTS[event.type]

  // No-op events (weight 0) — record the call but skip the DB write
  if (weight === 0) return

  // Prisma transaction callback receives an omitted client type — use the
  // inferred `tx` type directly without annotation to keep strict-mode happy.
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { trustScore: true },
    })

    if (!user) return // user not found — silent no-op

    const newScore = Math.min(
      TRUST_MAX,
      Math.max(TRUST_MIN, user.trustScore + weight)
    )

    await tx.user.update({
      where: { id: userId },
      data: { trustScore: newScore },
    })
  })
}

/**
 * Get a user's current trust score from the DB.
 * Returns TRUST_DEFAULT if the user is not found.
 */
export async function getUserTrustScore(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { trustScore: true },
  })
  return user?.trustScore ?? TRUST_DEFAULT
}

// ─────────────────────────────────────────────
// Campaign spam risk evaluation
// ─────────────────────────────────────────────

export interface CampaignRiskEvaluation extends NearDuplicateCampaignResult {
  trustDelta: number
  recommendedEvent: Extract<TrustEvent, { type: 'CAMPAIGN_SPAM_DETECTED' }> | null
}

/**
 * Evaluate a submission against a corpus of known campaign texts/fingerprints
 * and return the SimHash match result alongside the trust penalty event.
 */
export function evaluateSubmissionCampaignRisk(
  candidate: string,
  corpus: Array<string | bigint>,
  threshold: number = DEFAULT_SIMHASH_THRESHOLD
): CampaignRiskEvaluation {
  const match = isNearDuplicateCampaign(candidate, corpus, threshold)
  if (match.isDuplicate) {
    return {
      ...match,
      trustDelta: TRUST_EVENT_WEIGHTS.CAMPAIGN_SPAM_DETECTED,
      recommendedEvent: {
        type: 'CAMPAIGN_SPAM_DETECTED',
        weight: -25,
      },
    }
  }
  return {
    ...match,
    trustDelta: 0,
    recommendedEvent: null,
  }
}
