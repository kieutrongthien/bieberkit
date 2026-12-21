# blank
#
# @file        Dockerfile
# @description The image of the server: one image that runs as web, worker, scheduler or migrate (spec section 19.1).
# @author      Example Author <example@example.com>
# @copyright   Copyright (c) 2026 Example Author
# @license     UNLICENSED

# syntax=docker/dockerfile:1
FROM node:26-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS build
ENV PNPM_HOME=/pnpm
ENV PATH=/pnpm:$PATH
RUN npm install --global pnpm@12.21.0
WORKDIR /app
# The lockfile first, so that the layers of the dependencies stay cached until it changes (DEP-01).
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --offline --frozen-lockfile
RUN pnpm exec bieberkit build
# The plugins of the project, which the image runs as they are published: from their build.
RUN pnpm --recursive --filter './plugins/*' run build
# A self-contained folder with no development dependencies (DEP-02). The config and the migrations sit beside it, where the server looks.
RUN pnpm deploy --filter=blank-server --prod /out/apps/server
# A new project has no migrations yet, and the folders of the volumes are made here: the runtime image has no shell to make them in.
RUN mkdir -p /out/migrations /out/storage /out/data && cp bieberkit.config.ts package.json /out/ && if [ -d migrations ]; then cp -r migrations/. /out/migrations/; fi
RUN node deploy/image.mjs /out
RUN mkdir -p /out/public/admin && cp -r apps/admin/dist/. /out/public/admin/

FROM dhi.io/node:26@sha256:709a0d20b4c87158698eda9cc48d0cd56c3ef5ab96dab8bdb81d8813aaf2f467 AS runtime
ENV NODE_ENV=production
WORKDIR /app
# Not root, and nothing in the image to write to: the data and the files are volumes. Their folders come with the copy, owned by the
# user of the process: a new volume takes the owner of the folder that it is mounted on, and would be root's without one.
COPY --from=build --chown=1000:1000 /out ./
USER 1000
EXPOSE 3000
# The process is node, never pnpm or npm, so that SIGTERM reaches the application (DEP-03). The role is the command (DEP-05).
ENTRYPOINT ["node", "apps/server/src/main.ts"]
CMD ["web"]
