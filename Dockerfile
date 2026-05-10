# syntax=docker/dockerfile:1.7

# Multi-stage build for Next.js 16 + Prisma 7 + Node 22.
# Final image is the `standalone` output (~250 MB).

# ─── 1. deps ────────────────────────────────────────────────────────────────
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat

COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund --legacy-peer-deps

# ─── 2. build ───────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time placeholder — Prisma 7 reads DATABASE_URL via prisma.config.ts
# on `prisma generate` and Next 16 instantiates Prisma client during page-data
# collection. Real URL is injected at runtime by docker-compose.
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build?schema=public

# NEXT_PUBLIC_* must be available at build time — Next inlines them into the
# client bundle. compose passes them via `build.args`.
ARG NEXT_PUBLIC_METRICA_ID
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_METRICA_ID=$NEXT_PUBLIC_METRICA_ID
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL

RUN npx prisma generate
RUN npm run build

# ─── 3. runner ──────────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl wget

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1

CMD ["node", "server.js"]

# ─── 4. tools (db push, seed) ──────────────────────────────────────────────
# Used as one-shot:
#   docker compose -f docker-compose.prod.yml run --rm migrate
FROM node:22-alpine AS tools
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY --from=builder /app /app
CMD ["sh"]
