# One entry point for local and CI checks.
# `uv` must be on PATH, or pass UV=/path/to/uv.
UV ?= uv

.PHONY: install check check-backend check-frontend e2e up down prod-up prod-data prod-down \
	restore-db

# The production stack on this computer, as on the server: secrets in deploy/local-etc/*.env
# (copy the .env.example files), the current database name in deploy/local-etc/state.env.
LOCAL_ETC = $(CURDIR)/deploy/local-etc
PROD_LOCAL = POSTUPAY_ETC=$(LOCAL_ETC) SITE_ADDRESS=localhost DB_IMAGE=postupay-db:local \
	API_IMAGE=postupay-api:local WEB_IMAGE=postupay-web:local docker compose -p postupay \
	-f deploy/compose.prod.yml --env-file $(LOCAL_ETC)/db.env --env-file $(LOCAL_ETC)/state.env

# Install dependencies of both parts from their lock files.
install:
	cd backend && $(UV) sync --frozen
	cd frontend && npm ci

check: check-backend check-frontend

check-backend:
	cd backend && $(UV) run ruff check . && $(UV) run ruff format --check . && $(UV) run mypy && $(UV) run pytest -q

check-frontend:
	cd frontend && npm run lint && npm run typecheck && npm test && npm run build

# Browser tests: layout, themes, accessibility, offline shell. Needs `npx playwright install chromium`.
e2e:
	cd frontend && npm run test:e2e

up:
	docker compose up --build -d --wait

down:
	docker compose down

prod-up:
	@for name in db web; do \
		if [ ! -f "deploy/local-etc/$$name.env" ]; then \
			echo "Missing deploy/local-etc/$$name.env; copy the .env.example files and set local values." >&2; \
			exit 1; \
		fi; \
	done
	@[ -f deploy/local-etc/state.env ] || echo POSTUPAY_DB=postupay > deploy/local-etc/state.env
	docker build -t postupay-db:local db
	docker build -t postupay-api:local backend
	docker build -f frontend/Dockerfile -t postupay-web:local .
	$(PROD_LOCAL) up -d --wait

# A data release into the local stack, as `make deploy-data` does it on the server (without the
# signature check):  make prod-data DATA=postupay-data:2026-11-12
prod-data:
	@test -n "$(DATA)" || { echo "set DATA to a data image" >&2; exit 1; }
	target=postupay_$$(date -u +%Y%m%d%H%M%S) && \
	docker run --rm --network postupay_default --env-file deploy/local-etc/db.env \
		-e TARGET_DB=$$target "$(DATA)" && \
	echo POSTUPAY_DB=$$target > deploy/local-etc/state.env
	$(PROD_LOCAL) up -d --wait api

prod-down:
	$(PROD_LOCAL) down

# Load the database prepared by Harvester (needs the stack from `make up`):
#   make restore-db FILE=../Database-raw/postupay-2026-11-07.dump
restore-db:
	docker compose exec -T db sh -c 'pg_restore -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" --no-owner --clean --if-exists' < "$(FILE)"
