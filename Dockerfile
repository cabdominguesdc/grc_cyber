FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat

# Build stage
FROM base AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
# Placeholders so env.ts doesn't throw at module-level during next build
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
ENV AUTH_SECRET=build-time-placeholder-secret
RUN npm run build

# Runtime stage — install prod deps natively (avoids broken symlinks from COPY)
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/package.json       ./package.json
COPY --from=builder /app/package-lock.json  ./package-lock.json
RUN npm ci --omit=dev
COPY --from=builder /app/prisma    ./prisma
RUN npx prisma generate
COPY --from=builder /app/.next     ./.next
COPY --from=builder /app/public    ./public
RUN chown -R nextjs:nodejs /app
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "node_modules/next/dist/bin/next", "start"]
