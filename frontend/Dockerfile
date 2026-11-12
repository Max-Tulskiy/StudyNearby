# The production site: the bundle built with Node, served by Caddy. Built from the repository
# root (it needs deploy/Caddyfile):  docker build -f frontend/Dockerfile .
FROM node:24.13.0-alpine AS build

WORKDIR /srv
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The production bundle never carries a map key: the site reads it from /config.js at run time.
RUN VITE_YANDEX_MAPS_API_KEY='' npm run build

FROM caddy:2.11.6-alpine

COPY --from=build /srv/dist /srv/dist
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY deploy/config.js.tmpl /srv/dist/config.js
RUN mkdir -p /data /config && chown -R 10001:10001 /data /config
USER 10001:10001

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/healthz"]
