# One entry point for local and CI checks.
# `uv` must be on PATH, or pass UV=/path/to/uv.
UV ?= uv

.PHONY: install check check-backend check-ingestion check-frontend e2e up down load-geography

# Install dependencies of all three parts from their lock files.
install:
	cd backend && $(UV) sync --frozen
	cd ingestion && $(UV) sync --frozen
	cd frontend && npm ci

check: check-backend check-ingestion check-frontend

check-backend:
	cd backend && $(UV) run ruff check . && $(UV) run ruff format --check . && $(UV) run mypy && $(UV) run pytest -q

check-ingestion:
	cd ingestion && $(UV) run ruff check . && $(UV) run ruff format --check . && $(UV) run mypy && $(UV) run pytest -q

check-frontend:
	cd frontend && npm run lint && npm run typecheck && npm test && npm run build

# Browser tests: layout, themes, accessibility, offline shell. Needs `npx playwright install chromium`.
e2e:
	cd frontend && npm run test:e2e

up:
	docker compose up --build -d --wait

down:
	docker compose down

# Apply migrations and fill the reference tables (needs the stack from `make up`).
load-geography:
	docker compose exec api alembic upgrade head
	docker compose exec api python -m app.geography.loader
