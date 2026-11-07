# One entry point for local and CI checks.
# `uv` must be on PATH, or pass UV=/path/to/uv.
UV ?= uv

.PHONY: install check check-backend check-frontend e2e up down restore-db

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

# Load the database prepared by Harvester (needs the stack from `make up`):
#   make restore-db FILE=../Database-raw/postupay-2026-11-07.dump
restore-db:
	docker compose exec -T db sh -c 'pg_restore -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" --no-owner --clean --if-exists' < "$(FILE)"
