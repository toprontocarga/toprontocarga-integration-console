# syntax=docker/dockerfile:1.7
# Consola de integração: imagem Next.js `standalone` para a homologação.
# Os segredos (credenciais do admin de serviço) só entram no arranque, pelo env do servidor.

ARG NODE_VERSION=22-alpine

FROM node:${NODE_VERSION} AS base
ENV NEXT_TELEMETRY_DISABLED=1
# Same version as "packageManager" in package.json
RUN npm install -g pnpm@11.9.0
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# No .git here, so the husky "prepare" hook is skipped
ENV HUSKY=0
RUN pnpm install --frozen-lockfile

FROM base AS build
# Badge text, fixed at build time (NEXT_PUBLIC_*)
ARG NEXT_PUBLIC_ENVIRONMENT_LABEL=HML
ENV NEXT_PUBLIC_ENVIRONMENT_LABEL=${NEXT_PUBLIC_ENVIRONMENT_LABEL}
# There are no secrets at build time; src/instrumentation.ts validates the env at start
ENV SKIP_ENV_VALIDATION=true
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
