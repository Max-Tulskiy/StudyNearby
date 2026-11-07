# One entry point for local and CI checks.
# `uv` must be on PATH, or pass UV=/path/to/uv.
UV ?= uv

.PHONY: install check check-backend check-ingestion check-frontend e2e up down load-geography ingest-registry ingest-admissions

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

# Import the register of accredited organisations from a file on disk:
#   make ingest-registry FILE=/path/to/data-20261029-structure-20160713.xml
# (needs the stack from `make up` and `make load-geography` first).
ingest-registry:
	docker compose cp "$(FILE)" worker:/tmp/register.xml
	docker compose exec worker python -m worker.cli ingest registry --file /tmp/register.xml

# Collect admission data from the websites of one region's institutions:
#   make ingest-admissions REGION=RU-KLU
# Needs CRAWLER_CONTACT in .env; without ANTHROPIC_API_KEY it only finds and fetches pages.
ingest-admissions:
	docker compose exec worker python -m worker.cli ingest admissions --region "$(REGION)"
