# ─────────────────────────────────────────────
# Shared dependencies and source
# ─────────────────────────────────────────────
FROM node:20-alpine AS base

WORKDIR /app

# argon2 falls back to node-gyp when no compatible prebuilt binary is available.
RUN apk add --no-cache python3 make g++ openssl

# Install dependencies first (better layer caching)
COPY package.json package-lock.json ./
# Prisma's postinstall hook runs `prisma generate`, so its schema must exist
# before npm ci executes lifecycle scripts.
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN npm ci --prefer-offline

# Copy all source files
COPY . .

# Generate Prisma client
RUN npx prisma generate

# The migration service needs Prisma and source files, but does not need a
# production Next.js build.
FROM base AS migrate
CMD ["npx", "prisma", "migrate", "deploy"]

# Build Next.js app
FROM base AS builder
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ─────────────────────────────────────────────
# Stage 2: Runner
# ─────────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

# Keep the shared libraries needed by the compiled argon2 and Prisma engines.
RUN apk add --no-cache libstdc++ openssl

# Security: run as non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy only the production build artefacts
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Set correct permissions
RUN chown -R nextjs:nodejs /app
RUN mkdir -p /app/uploads/community && chown -R nextjs:nodejs /app/uploads

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
