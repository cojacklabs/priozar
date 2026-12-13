# Build from the repository root:
#   docker build -f apps/service/Dockerfile .
# The hosted anonymous MCP service (apps/service). The website gets its own.
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./
# pnpm deploy also resolves the root manifest, which depends on workspace
# packages that are not on npm, so all of packages/ must be present.
COPY packages packages
COPY apps/service apps/service

RUN pnpm install --frozen-lockfile --filter "@cojacklabs/priozar-service..."
RUN pnpm --filter "@cojacklabs/priozar-service..." build
RUN pnpm --filter "@cojacklabs/priozar-service" deploy --legacy --prod /out

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out ./
USER node
EXPOSE 8080
CMD ["node", "dist/main.js"]
