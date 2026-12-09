/**
 * Shared TypeScript types for CyberRakshak.
 * Import specific types from here rather than from Prisma directly in UI code.
 */

// Re-export Prisma enums for use in UI without a direct Prisma import
export type {
  Role,
  AccountStatus,
  IndianState,
  AgeBand,
  UserType,
  ScamCategory,
  PostStatus,
  ReactionType,
  VerificationTokenType,
} from '@prisma/client'

// ─────────────────────────────────────────────
// Auth / Session
// ─────────────────────────────────────────────

export interface SessionUser {
  id: string
  email: string
  username: string
  role: import('@prisma/client').Role
  status: import('@prisma/client').AccountStatus
  trustScore: number
}

// ─────────────────────────────────────────────
// API response helpers
// ─────────────────────────────────────────────

export interface ApiSuccess<T = void> {
  success: true
  data: T
}

export interface ApiError {
  success: false
  code: string
  message: string
  fieldErrors?: Record<string, string[]>
}

export type ApiResponse<T = void> = ApiSuccess<T> | ApiError

// ─────────────────────────────────────────────
// Community / Feed
// ─────────────────────────────────────────────

export interface PostSummary {
  id: string
  displayName: string
  where: string
  category: import('@prisma/client').ScamCategory
  story: string
  actionTaken: string
  status: import('@prisma/client').PostStatus
  language: string
  createdAt: Date
  _count: {
    reactions: number
  }
}

export type ReactionCounts = Partial<
  Record<import('@prisma/client').ReactionType, number>
>

// ─────────────────────────────────────────────
// i18n
// ─────────────────────────────────────────────

export type Locale = 'en' | 'hi'

export const SUPPORTED_LOCALES: Locale[] = ['en', 'hi']
export const DEFAULT_LOCALE: Locale = 'en'

// ─────────────────────────────────────────────
// Pagination
// ─────────────────────────────────────────────

export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
