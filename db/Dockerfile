# Official PostgreSQL plus PostGIS from the PGDG package repository that the
# official image already uses. The upstream postgis/postgis image has no arm64
# build, and building on the official base keeps one trusted publisher.
FROM postgres:16.16-bookworm

# PGDG ships PostGIS built against its newest 16.x minor, which can be ahead of
# this base image's server; the library then fails to load (undefined symbol).
# postgresql-16 in the same install upgrades the server to the minor PostGIS
# was built for, so the two always match.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-16 \
        postgresql-16-postgis-3 \
        postgresql-16-postgis-3-scripts \
    && rm -rf /var/lib/apt/lists/*
