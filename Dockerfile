# The production image: the built site, served by Caddy (#16). Build it with scripts/serve-image.sh.

# The major version .nvmrc names.
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# `prepare` points git at the repo's hooks, and this image has no git.
RUN npm pkg delete scripts.prepare && npm ci
COPY . .
RUN npm run build

FROM caddy:2-alpine
ARG REVISION
LABEL org.opencontainers.image.source="https://github.com/gartholomew/retirement-planning" \
      org.opencontainers.image.revision="$REVISION"
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
