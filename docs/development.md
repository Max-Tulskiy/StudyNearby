# Development guide

## Layout

| Path | What |
|---|---|
| `backend/` | API (FastAPI); reads the database, does not create it |
| `frontend/` | web application (React, TypeScript, Vite, Tailwind) |
| `db/` | PostgreSQL 16 + PostGIS image |
| `docker-compose.yml` | local environment: `db`, `api`, `frontend` |
| `Makefile` | the same checks locally and in CI |

## Prerequisites

Docker Desktop, Node.js 24, [uv](https://docs.astral.sh/uv/) (it installs Python 3.12 by itself).
On Apple Silicon the database image is built locally because the upstream `postgis/postgis`
image has no arm64 build.

## Running everything

```bash
cp .env.example .env      # then change POSTGRES_PASSWORD
docker compose up --build -d --wait
```

| URL | Service |
|---|---|
| http://127.0.0.1:5173 | web application (dev server, hot reload; `/api` is proxied) |
| http://127.0.0.1:8000/api/health | API |
| http://127.0.0.1:8000/api/docs | API documentation |
| 127.0.0.1:5432 | database (bound to localhost only) |

`docker compose down` stops it, `docker compose down -v` also deletes the database.

## Checks

```bash
make install  # once: dependencies from the lock files
make check    # lint, types and unit tests for backend and frontend, plus a build
make e2e      # browser tests (needs: cd frontend && npx playwright install chromium)
```

If `uv` is not on `PATH`, pass it: `make check UV=/path/to/uv`.
Frontend budgets (LCP <= 2.5 s, accessibility >= 90) are checked with `npm run lighthouse`
in `frontend/`; set `CHROME_PATH` to a Chrome/Chromium binary if none is installed.

## The database

The product only reads the database. Its schema, reference geography, the register of
institutions and the admission data are prepared by a separate project, **Harvester**
(`../Harvester`), which hands over a dump. Load it into the database from compose:

```bash
make up
make restore-db FILE=../Database-raw/postupay-2026-11-07.dump
```

A change of the schema is made in Harvester (a migration there), then `make publish-schema` in
Harvester refreshes `backend/tests/schema.sql` and `backend/tests/geography.sql` here, and the
SQLAlchemy models in `backend/app/*/models.py` are brought in line with it.

Database tests build their database from those two files. They need an **empty separate**
database, because they replace everything in it:

```bash
docker compose exec db createdb -U postupay postupay_test
export TEST_DATABASE_URL="postgresql+psycopg://postupay:<password>@127.0.0.1:5432/postupay_test"
```

## Front-end: design and catalog API

- **Design source.** The screens come from the Claude Design export kept in `design/mockups/`
  (open `Main.dc.html` for the clickable prototype; `DesignSystem.dc.html` is the style sheet
  of components). Its stylesheet was ported to `frontend/src/styles/ds.css`, app layout lives in
  `frontend/src/styles/layout.css`. There is no Tailwind.
- **Catalog data.** Screens request `/api` endpoints through `frontend/src/data/api.ts`; the Vite dev server proxies them to the backend. Reference regions and the saved city load before routes render. Admission chance and student scores remain in the browser.
- **Tests.** Unit and browser tests mock the catalog API with contract-shaped data in `frontend/src/test/fixtures/`. The fixture institutions retain their real names and coordinates, while scores, places, and prices are invented. Tests do not need a running backend.
- **Student data** is kept in `localStorage` (`postupay.profile`, `postupay.compare`); scores are not sent to the API.
- **Map** is Yandex Maps JS API v3. It needs a key in `VITE_YANDEX_MAPS_API_KEY` (in `.env`, passed
  to the dev server by compose): developer.tech.yandex.ru → «JavaScript API и HTTP Геокодер», with
  `localhost` in «Ограничение по HTTP Referer» (without it the key does not work; the field takes
  domain names only, so open the app as http://localhost:5173, not 127.0.0.1). Leave «Ограничение
  по IP-адресам» empty: it checks the browser's public address.
  Without a key the map screen says so and the list view still works. Free use requires an open
  service, the Yandex logo and copyright kept visible and the daily request limit respected.
- **Commands:** `npm test` (unit and screen tests), `npm run test:e2e` (browser tests incl.
  accessibility and the main flow), `npm run lighthouse` (budgets).
