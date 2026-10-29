# Tasks

## 1. Repository and environment

- [x] 1.1 Create `backend/`, `frontend/`, `ingestion/` with minimal runnable apps; verify each starts and answers a health check (`GET /api/health` returns 200).
- [x] 1.2 Write `docker-compose.yml` with PostgreSQL 16 + PostGIS, API, front-end dev server, worker; verify `docker compose up` brings all services to healthy state.
- [x] 1.3 Add `.env.example` and configuration loading with validation; verify the API refuses to start when a required variable is missing (unit test).

## 2. Database baseline

- [ ] 2.1 Add Alembic with a first migration enabling `postgis` and `pg_trgm`; verify a CI job upgrades an empty database and `SELECT postgis_version()` succeeds. _(Pending: verified locally with the same compose + pytest commands; the CI job `stack` has not run on GitHub yet.)_
- [x] 2.2 Document the migration workflow in `docs/development.md`; verify a fresh clone can follow it to a migrated database.

## 3. Front-end shell

- [x] 3.1 Create design tokens, light/dark themes and the theme switcher; verify with a component test that the system preference and the manual override both apply and persist.
- [x] 3.2 Build the responsive layout and the five-destination navigation (bottom bar on phones, side bar on wide screens); verify with Playwright at 360 px and 1280 px that there is no horizontal scroll and targets are at least 44 px.
- [x] 3.3 Build loading, empty and error state components in Russian; verify with component tests that each state renders its next-step action.
- [x] 3.4 Add PWA manifest, icons and application-shell caching; verify with a Lighthouse PWA audit and an offline Playwright test that the shell renders without network.

## 4. Quality gates

- [x] 4.1 Add linters, type checkers and test runners for all three parts and a `make check` target; verify it passes on a clean checkout.
- [ ] 4.2 Add the GitHub Actions pipeline (`.github/workflows/ci.yml`) running `make check` plus the migration job; security jobs are added by `add-devsecops-pipeline`; verify a deliberately broken commit fails the pipeline. _(Pending: workflow written and linted with actionlint; a deliberately broken commit has not been pushed yet.)_
- [ ] 4.3 Add Lighthouse CI as a GitHub Actions job with the 2.5 s LCP and 90 accessibility budgets for the home page; verify the job fails when the budget is artificially lowered. _(Pending: budgets pass locally (LCP 1.65 s median, accessibility 100) and a lowered budget fails; the CI job `lighthouse` has not run on GitHub yet.)_
- [x] 4.4 Write `README.md` quick start; verify a new contributor can run the project following only the README.
