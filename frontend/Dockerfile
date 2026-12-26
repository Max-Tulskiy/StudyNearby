# The production site: the bundle built with Node, served by Caddy. Built from the repository
# root (it needs deploy/Caddyfile and deploy/waf):  docker build -f frontend/Dockerfile .
FROM node:24.24.0-alpine AS build

WORKDIR /srv
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The production bundle never carries a map key: the site reads it from /config.js at run time.
RUN VITE_YANDEX_MAPS_API_KEY='' npm run build

# Caddy with the two plugins the Caddyfile uses, built from the same Caddy release as the image:
# Coraza, the WAF that runs the OWASP Core Rule Set (ModSecurity's rules), and the request rate
# limit. Pinned: coraza-caddy by release, caddy-ratelimit by commit (its only tag is from 2024).
# The two replacements bring fixes for known vulnerabilities that this Caddy release does not have
# yet (SEC-015); drop them when a newer Caddy requires these versions or later.
FROM caddy:2.11.9-builder-alpine AS caddy
RUN xcaddy build v2.11.9 \
      --with github.com/corazawaf/coraza-caddy/v2@v2.6.2 \
      --with github.com/mholt/caddy-ratelimit@v0.1.1-0.20260612195517-5625512f24f6 \
      --replace golang.org/x/net=golang.org/x/net@v0.64.0 \
      --replace github.com/klauspost/compress=github.com/klauspost/compress@v1.20.2

FROM caddy:2.11.9-alpine

# The base image is rebuilt less often than Alpine publishes security fixes.
RUN apk upgrade --no-cache

COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
COPY --from=build /srv/dist /srv/dist
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY deploy/waf/ /etc/caddy/waf/
COPY deploy/config.js.tmpl /srv/dist/config.js
RUN mkdir -p /data /config && chown -R 10001:10001 /data /config
USER 10001:10001

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/healthz"]
