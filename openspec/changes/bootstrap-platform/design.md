# Design

## Context

Greenfield repository. See proposal.md for motivation. Stack and conventions are fixed in `openspec/config.yaml`. The team is one student developer working with AI assistance, so tooling must be boring, well documented and runnable with one command.

## Goals / Non-Goals

**Goals:**
- One command (`docker compose up`) starts database, API, front-end and worker locally.
- Every later change can add a migration, an endpoint and a screen without touching the scaffolding.
- Performance and accessibility budgets are enforced by CI, not by good intentions.

**Non-Goals:**
- Production deployment (done after the first usable change set).
- Any domain tables beyond a health-check migration.

## Decisions

- **Monorepo with three deployable parts** (`backend`, `frontend`, `ingestion`) sharing one database. The worker is separate from the API so that long crawls never slow user requests.
  Alternative: single Python service. Rejected: crawling with a headless browser has very different resource needs.
- **PostgreSQL 16 + PostGIS + pg_trgm.** PostGIS gives distance queries for proximity ordering; pg_trgm gives typo-tolerant name search. Alternative: SQLite. Rejected: no geospatial functions, weak concurrency for the worker.
- **Alembic migrations from the first commit**, tested by upgrading an empty database in CI.
- **Front-end:** React + TypeScript + Vite; Tailwind CSS with design tokens as CSS variables so that the dark theme is a variable swap; shadcn/ui (Radix) for accessible primitives; Framer Motion for transitions; PWA via a Vite plugin with a precached application shell only (no offline data).
- **Lighthouse CI** runs against the built front-end with mobile emulation; it fails the pipeline when LCP > 2.5 s or accessibility < 90.
- **API conventions:** JSON, `/api` prefix, Pydantic response models, error body `{code, message}` with Russian `message`.
- **Quality gates:** ruff + mypy + pytest for Python; ESLint + tsc + Vitest for the front-end; a single `make check` runs all.

## Risks / Trade-offs

- [Lighthouse numbers vary between machines] → budget has headroom (target 2.0 s locally) and CI uses fixed throttling settings.
- [PWA caching can serve stale code] → versioned service worker with update prompt.
- [Too much scaffolding for a small project] → only the pieces named above; no component library beyond shadcn/ui.
