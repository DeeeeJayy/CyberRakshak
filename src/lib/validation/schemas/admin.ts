/**
 * Admin validation schemas (Zod v4).
 *
 * IMPORTANT: Role self-assignment is explicitly forbidden.
 * `updateRoleSchema` must only be used server-side.
 * The userId to modify must come from the request parameter / path,
 * NOT from the request body. The schema validates the new role only.
 * The server handler is responsible for preventing self-assignment
 * by comparing target userId against session userId.
 */

import * as z from 'zod'

// Keep in sync with prisma/schema.prisma
export const PostStatusValues = [
  'VISIBLE',
  'LIMITED',
  'REMOVED',
  'PENDING_REVIEW',
] as const

export const AllowedRoleValues = [
  'USER',
  'CONTRIBUTOR',
  'MODERATOR',
] as const

// ─────────────────────────────────────────────
// Moderate a community post
// ─────────────────────────────────────────────

export const moderatePostSchema = z
  .object({
    postId: z.string().min(1, 'Post ID is required'),

    status: z.enum(PostStatusValues, {
      error: 'Invalid post status',
    }),

    moderatorNote: z
      .string()
      .max(500, 'Moderator note must be at most 500 characters')
      .transform((v) => v.trim())
      .optional(),
  })
  .strip()

// ─────────────────────────────────────────────
// Update a user's role
//
// Design: userId intentionally NOT in this schema.
// The handler reads target userId from URL params / path.
// Comparing session.userId !== targetUserId prevents self-assignment.
// ADMIN role cannot be granted through this schema — only via env bootstrap.
// ─────────────────────────────────────────────

export const updateRoleSchema = z
  .object({
    /**
     * The new role to assign.
     * ADMIN is deliberately excluded — admin bootstrap is env-only.
     */
    role: z.enum(AllowedRoleValues, {
      error: 'Role must be one of: USER, CONTRIBUTOR, MODERATOR',
    }),
  })
  .strip()

export const adminBootstrapSchema = z.object({
  email: z.string().email().max(255).transform((value) => value.trim().toLowerCase()),
  secret: z.string().min(1).max(256),
}).strip()

export const updateAccountStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BANNED']),
}).strip()

// ─────────────────────────────────────────────
// Exported types
// ─────────────────────────────────────────────

export type ModeratePostInput = z.infer<typeof moderatePostSchema>
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>
export type AdminBootstrapInput = z.infer<typeof adminBootstrapSchema>
export type UpdateAccountStatusInput = z.infer<typeof updateAccountStatusSchema>
