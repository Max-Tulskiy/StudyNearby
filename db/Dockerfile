# Official PostgreSQL plus PostGIS from the PGDG package repository that the
# official image already uses. The upstream postgis/postgis image has no arm64
# build, and building on the official base keeps one trusted publisher.
FROM postgres:16.15-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-16-postgis-3 \
        postgresql-16-postgis-3-scripts \
    && rm -rf /var/lib/apt/lists/*
