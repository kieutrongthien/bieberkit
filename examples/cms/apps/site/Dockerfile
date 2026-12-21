# syntax=docker/dockerfile:1
# cms
#
# @file        apps/site/Dockerfile
# @description Builds the public site as a standalone Nitro Node image (spec section 19.7).
# @author      Example Author <example@example.com>
# @copyright   Copyright (c) 2026 Example Author
# @license     UNLICENSED

FROM ghcr.io/pnpm/pnpm:12.21.0@sha256:168feba88e6a1684c99a62cbf4fe361d4e683e2a6c920d3b0acde7e15a28b62d AS package-manager
FROM node:26-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS build
COPY --from=package-manager /usr/local/bin/pnpm /usr/local/bin/pnpm
ENV PNPM_HOME=/pnpm
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --offline --frozen-lockfile
RUN pnpm exec bieberkit client:generate
RUN pnpm --filter ./apps/site exec vite build

FROM dhi.io/node:26@sha256:709a0d20b4c87158698eda9cc48d0cd56c3ef5ab96dab8bdb81d8813aaf2f467 AS runtime
ENV NODE_ENV=production APP_ENV=production NITRO_HOST=0.0.0.0 NITRO_PORT=3000 SERVER_SHUTDOWN_TIMEOUT=20
WORKDIR /app
COPY --from=build /app/apps/site/.output/ ./
USER 1000
EXPOSE 3000
ENTRYPOINT ["node", "server/index.mjs"]
