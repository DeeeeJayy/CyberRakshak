# CyberRakshak — System Architecture

## Overview

CyberRakshak is a **modular monolith** built on the Next.js App Router. All modules share one deployment unit and one database, but are organized into clearly bounded feature modules under `src/modules/`. This simplifies deployment for a startup while keeping the codebase navigable.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript strict) |
| Styling | Tailwind CSS v4 + custom design tokens |
| Animation | Framer Motion (UI), CSS @keyframes (ambient), Three.js/R3F (hero scene) |
| Database | PostgreSQL 16 |
| ORM | Prisma 6 |
| Auth | Auth.js v5 (credentials + sessions) |
| Password | Argon2id |
| Validation | Zod (every API boundary) |
| i18n | Next.js native [locale] routing + JSON dictionaries |
| Deployment | Docker + docker-compose / any Node.js host |

---

## Directory Layout

```
src/
  app/                  # Next.js App Router
    [locale]/           # i18n root — all routes nested here
      (public)/         # Unauthenticated public pages
      (auth)/           # Login, register, password reset
      (dashboard)/      # Authenticated user area
      admin/            # Admin panel (ADMIN role only)
    api/                # Route handlers

  components/           # Shared UI components
    ui/                 # Primitive/atomic components
    layout/             # Header, Footer, Nav
    dashboard/          # Dashboard-specific widgets
    auth/               # Auth form components
    shared/             # Cross-cutting components
    three/              # Three.js / R3F hero scene
    motion/             # Framer Motion wrappers

  modules/              # Feature modules (bounded contexts)
    authentication/     # Auth logic, session handling
    users/              # User CRUD, profiles
    awareness/          # Content management
    community/          # Posts, reactions, reports, appeals, and feed
    trust/              # Trust score engine
    intelligence/       # Scam pattern analysis
    reporting/          # Scam reporting flow
    safety-score/       # Protection score calculation
    administration/     # Admin operations

  lib/                  # Infrastructure and utilities
    auth/               # Auth.js config
    db/                 # Prisma singleton
    validation/         # Zod schemas
    security/           # CSRF, headers, sanitization
    content-filter/     # PII/contact detection
    rate-limit/         # Rate limiting abstraction
    realtime/           # Future: WebSocket/SSE
    i18n/               # i18n helpers
    utils/              # cn(), date helpers, etc.

  messages/             # Translation files (en, hi; ready for more)
  services/             # External service integrations
  hooks/                # React hooks
  types/                # Shared TypeScript types
```

---

## Request Lifecycle

```
Browser Request
  │
  ▼
src/proxy.ts           (locale injection + auth cookie check)
  │
  ▼
Next.js App Router     (layout.tsx → page.tsx hierarchy)
  │
  ▼
Server Component       (reads session, loads data)
  │
  ▼
Module Logic           (src/modules/*/  — business logic)
  │
  ▼
Prisma ORM             (parameterized queries only)
  │
  ▼
PostgreSQL 16
```

---

## Authentication

Auth.js v5 uses a **Credentials provider** (email + Argon2id password) with JWT cookies. Each login also creates a revocable `Session` row containing a random session ID; the JWT callback checks that row on requests, refreshes its expiry with active JWT sessions, and removes the session on logout. The external retention job deletes expired session rows. New users can finish profile setup before verifying their email; email verification is required before community posting and other protected actions.

Session flow:
1. Login → Argon2id verification → Auth.js session created
2. An HTTP-only, SameSite=Strict cookie holds the Auth.js JWT; `Session` stores a separate random revocation ID
3. Proxy checks for the session cookie as an early redirect only
4. Protected layouts and route handlers must validate `auth()` and roles server-side
5. Logout and password reset delete server-side session IDs, invalidating extant JWT cookies

Registration, verification, reset, and resend APIs accept same-origin requests and validate inputs with the existing Zod schemas. Verification and reset secrets are random 256-bit values; only SHA-256 hashes are persisted, and tokens expire and can be used once. Login errors are generic and login rate limits are keyed using hashed email and IP identifiers.

Authentication emails use the Resend HTTP API when `RESEND_API_KEY` and `EMAIL_FROM` are configured. In development without credentials, a clearly labeled `mock email, not delivered` link is written to the server log. Production delivery fails closed when credentials are missing or the provider rejects a message; password-reset responses remain generic to avoid account enumeration.

The rate limiter uses atomic Upstash Redis REST commands when configured. Without Redis it falls back to a bounded process-memory store, which is suitable only for a single development instance. Set `RATE_LIMIT_REQUIRE_SHARED_STORE=true` in a horizontally scaled deployment to fail closed when shared Redis credentials are missing. Shared-store errors deny sensitive requests temporarily.

Community members can file a report against another visible story or appeal a limited/removed story. Cases are private to the moderation queue, can be reopened after closure, and require an explanatory moderator decision. Account deletion anonymizes case reporters and removes authored stories through normal relation cleanup.

Role hierarchy: `USER → CONTRIBUTOR → MODERATOR → ADMIN`

New registrations always receive `USER`. Role elevation only via admin panel or env-bootstrapped first admin.

---

## Security Layers

1. **Input validation** — Zod schemas on every form, API route, and Server Action
2. **Parameterized queries** — Prisma only; no raw queries with user input
3. **Content filter** — Blocks Indian phone numbers, emails, UPI IDs, URLs, Aadhaar, PAN, card numbers in community text
4. **PII normalization** — Unicode NFKC, Devanagari numerals → ASCII, de-leetspeak before filtering
5. **Rate limiting** — IP + user-based limits on login, signup, posting, reactions
6. **Session security** — HTTP-only, Secure in production, SameSite=Strict, server-side invalidation
7. **Soft delete** — User data never hard-deleted immediately; `deletedAt` timestamp used
8. **Audit logging** — All privilege changes, moderation actions, and admin operations recorded

---

## i18n

Next.js native `[locale]` routing. No third-party i18n library required.

- `src/proxy.ts` — detects preferred locale from `Accept-Language` header and redirects
- `src/i18n.ts` — dictionary loader (server-only)
- `src/messages/en.json` — English translations
- `src/messages/hi.json` — Hindi translations
- Future: `ta.json`, `te.json`, `bn.json`, `mr.json`, `gu.json`, `kn.json`, `ml.json`

---

## 3D Hero Scene

A single Three.js scene rendered via `@react-three/fiber` and `@react-three/drei`, placed only on the homepage hero section. It is:
- Loaded lazily (Next.js `dynamic(() => import(...), { ssr: false })`)
- Replaced with a CSS fallback on low-end devices (`prefers-reduced-motion`, mobile detection)
- Kept minimal: no physics, no heavy post-processing

---

## Database Design Principles

- `cuid()` primary keys for all tables
- Soft delete on `User` (`deletedAt` field)
- All timestamps in UTC
- Indexes on every lookup column (email, username, status, role, category, createdAt)
- PlatformStats is a single-row aggregate updated by application logic; no fabricated data
- Indian states/UTs stored as enum (coarse location only — never precise GPS coordinates)
- Community posts go through `PENDING_REVIEW` before becoming `VISIBLE`

---

## Performance Considerations

- Tailwind CSS v4 with CSS-first configuration (no JS config file)
- Turbopack in development
- Google Fonts loaded via `next/font/google` (self-hosted at edge, no FOUT)
- Three.js loaded only on pages that use it
- Images through `next/image` with lazy loading
- Mobile-first responsive design for India's mid-range Android user base
