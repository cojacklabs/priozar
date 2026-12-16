# The priozar.sh website. Build from the repository root:
#   docker build -f apps/website/Dockerfile .
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./
# The footer version, the docs pages and the changelog page come from outside
# the app: the changelog file and the parser the CLI shares with the site.
COPY docs docs
COPY CHANGELOG.md CHANGELOG.md
COPY src/changelog src/changelog
COPY apps/website apps/website

RUN pnpm install --frozen-lockfile --filter "@cojacklabs/priozar-website"
# Optional: the MCP address shown on the site. Railway passes service variables
# to declared build arguments.
ARG MCP_PUBLIC_URL
# The beta footer shows the commit it was built from. Railway sets these on a
# deployment; production shows the version alone.
ARG RAILWAY_ENVIRONMENT_NAME
ARG RAILWAY_GIT_COMMIT_SHA
RUN echo "footer build: environment=${RAILWAY_ENVIRONMENT_NAME:-none} commit=${RAILWAY_GIT_COMMIT_SHA:-none}"
RUN pnpm --filter "@cojacklabs/priozar-website" build

FROM caddy:2-alpine
COPY apps/website/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/apps/website/dist /srv
# The image ships caddy with a file capability that a non-root user with all
# capabilities dropped cannot execute. Port 8080 does not need it.
RUN apk add --no-cache libcap && setcap -r /usr/bin/caddy
USER 1000:1000
EXPOSE 8080
