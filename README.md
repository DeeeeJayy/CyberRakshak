# CyberRakshak — साइबर रक्षक

**Empowering people to recognize, understand, and defend against digital threats.**

A startup-grade, public-facing cybersecurity awareness and community defense platform built for India.

> **Independence Notice:** CyberRakshak is an independent awareness platform. It is not affiliated with, endorsed by, or a substitute for any government agency. Helpline numbers listed are official government resources.

---

## Quick Start (Docker)

```bash
# 1. Clone and copy env
cp .env.example .env.local
# Edit .env.local with your secrets

# 2. Start everything on Windows (database, migrations, app)
.\start.ps1

# On macOS/Linux, use the base Compose setup and configure Resend for verification email.
# docker compose --env-file .env.local up -d --build

# 3. Open the app (the compose migration service runs before the app)
open http://localhost:3000
```

---

## Development Setup

### Prerequisites
- Node.js 20+
- PostgreSQL 16
- npm 10+

### Install dependencies

```bash
npm install
```

### Configure environment

```bash
cp .env.example .env.local
# Set DATABASE_URL and AUTH_SECRET; configure Resend and Upstash for production
```

### Run database migrations

```bash
npx prisma migrate dev
```

### Start development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Development Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (Webpack) |
| `npm run build` | Production build (Webpack) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npx prisma studio` | Open Prisma Studio |
| `npx prisma migrate dev` | Create & apply migration |
| `npx prisma migrate deploy` | Apply migrations in production |
| `npm run maintenance:retention` | Purge expired sessions/tokens, old activity/audit records, and anonymized deleted accounts; schedule externally |
| `npx tsc --noEmit` | Type-check without building |

---

## Environment Variables

See `.env.example` for all required variables. Key ones:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `DATA_REGION` | Informational deployment region; provision the database in this region with your hosting provider |
| `AUTH_SECRET` | Auth.js session secret (generate with `openssl rand -hex 32`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional Google sign-in; configure both to show the Google button |
| `ADMIN_EMAIL` | Email to bootstrap first admin account |
| `ADMIN_BOOTSTRAP_SECRET` | One-time secret for admin bootstrap (clear after use) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend email delivery for verification and password reset; both values are required |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional shared, atomic rate limiting for multiple app instances |
| `RATE_LIMIT_REQUIRE_SHARED_STORE` | Set `true` to refuse startup unless shared Redis credentials are present |
| `TRUSTED_ORIGIN` | Expected public origin for state-changing browser requests |
| `RATE_LIMIT_*` | Request ceilings for named endpoints; shared across instances when Upstash is configured |
| `DEFAULT_LOCALE`, `SUPPORTED_LOCALES` | Locale defaults and supported locale configuration (`en,hi`) |
| `DAILY_ACTION_LIMIT` | Safety actions per account per India calendar day (default 10) |
| `MAX_POSTS_PER_DAY` | Story submissions per account per India calendar day (default 5; low-trust accounts get 1) |

For production email, create a Resend account, verify the sender domain, then configure `RESEND_API_KEY` and `EMAIL_FROM`. Without those values, registration and verification email delivery is unavailable in production. In local development, mock links are printed to the server log and are not delivered.

For a single local instance, the built-in process-memory rate limiter is sufficient for development. For multiple production instances, configure an Upstash Redis REST database with both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, then set `RATE_LIMIT_REQUIRE_SHARED_STORE=true`; shared limits use atomic Redis operations and app startup fails if the shared store is not configured. If the configured shared store is unavailable, sensitive requests are denied temporarily rather than bypassing limits.

At the public edge, overwrite `X-Forwarded-For` or append the connecting client address to it, and prevent direct public access to the app container. Rate-limit and audit IPs use the rightmost valid address in that header (then `X-Real-IP` as a fallback); forwarding headers must only be trusted when written by your proxy.

### Production operations

- Run `npx prisma migrate deploy` as a release step before starting the new app version. Do not run `migrate dev` in production.
- Back up PostgreSQL on a schedule using your database provider's managed backup or a verified `pg_dump` workflow. Test a restore before relying on backups.
- Monitor the app container and database for health, restarts, failed migrations, Resend delivery errors, and repeated `5xx` responses. Route logs do not contain email credentials; still restrict log access because development email mocks contain one-time links.
- Configure `NEXT_PUBLIC_APP_URL`, `AUTH_URL`, and `TRUSTED_ORIGIN` to the canonical HTTPS origin. Provision PostgreSQL and Redis in the intended data region; the app cannot enforce provider placement.
- Set up an external recurring job for `npm run maintenance:retention`; the application does not schedule this job itself.

### Optional Google sign-in

Create a Google OAuth client in Google Cloud Console and set its authorized redirect URI to `http://localhost:3000/api/auth/callback/google` for local development. For deployment, add `https://YOUR_DOMAIN/api/auth/callback/google` and set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the app's environment. The login page shows Google sign-in only when both values are configured. To avoid silently creating accounts without the required consent, Google sign-in links only to an existing CyberRakshak account whose email matches Google's verified email; new users should register with that email first.

## Implemented API routes

- `POST /api/auth/register`, `/api/auth/verify-email`, `/api/auth/resend-verification`, `/api/auth/forgot-password`, `/api/auth/reset-password`
- Auth.js handlers at `/api/auth/[...nextauth]`
- `GET/POST /api/community/posts` (search, topic, language, and date-order filters), `POST /api/community/actions`, `POST /api/community/reactions`, `POST /api/community/bookmarks`, `POST /api/community/topics`, `POST /api/community/cases` (reports and appeals), `GET /api/community/stats`, authenticated SSE at `/api/community/stream`
- Moderator case review at `GET/POST /api/admin/cases`; each decision requires an explanation shown to the affected author
- Admin and moderator APIs under `/api/admin/*`; environment-gated first-admin bootstrap at `POST /api/admin/bootstrap`
- Authenticated profile reads and updates at `GET/PATCH /api/user/profile`
- Authenticated data export and account deletion at `GET /api/user/export` and `DELETE /api/user/account`
- Admin-only read access to deployment settings at `GET /api/admin/settings`
- Readiness probe at `GET /api/health` (returns `503` when PostgreSQL is unavailable)

### Verification

- `npm test` runs unit tests.
- `npm run test:integration` runs the account and community HTTP workflow against a disposable running deployment configured with a separate test database. Set `CYBERRAKSHAK_TEST_BASE_URL`, `DATABASE_URL`, and `CYBERRAKSHAK_TEST_DATABASE=true` in that test environment; the suite creates and removes test accounts and must never target production.

---

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full system design.

---

## Security

- Argon2id password hashing
- HTTP-only, Secure, SameSite=Strict sessions
- Zod validation on every boundary
- India-aware PII/contact information blocking in community posts
- Rate limiting on all sensitive endpoints
- Content Security Policy headers

Report security issues responsibly — do not open public GitHub issues for vulnerabilities.

---

## Supported Languages

- English (`en`)
- हिन्दी — Hindi (`hi`)

Structure is ready for: Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam.
