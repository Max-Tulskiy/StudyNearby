# Development guide

## Layout

| Path | What |
|---|---|
| `backend/` | API (FastAPI), migrations (Alembic) |
| `ingestion/` | data-collection worker |
| `frontend/` | web application (React, TypeScript, Vite, Tailwind) |
| `db/` | PostgreSQL 16 + PostGIS image |
| `docker-compose.yml` | local environment: `db`, `api`, `worker`, `frontend` |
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
make check    # lint, types and unit tests for backend, ingestion and frontend, plus a build
make e2e      # browser tests (needs: cd frontend && npx playwright install chromium)
```

If `uv` is not on `PATH`, pass it: `make check UV=/path/to/uv`.
Frontend budgets (LCP <= 2.5 s, accessibility >= 90) are checked with `npm run lighthouse`
in `frontend/`; set `CHROME_PATH` to a Chrome/Chromium binary if none is installed.

## Database migrations

Migrations live in `backend/migrations/versions/`. Run these commands from `backend/` with
the database from compose running and `DATABASE_URL` pointing at it:

```bash
export DATABASE_URL="postgresql+psycopg://postupay:<password>@127.0.0.1:5432/postupay"
uv run alembic upgrade head                    # apply all migrations
uv run alembic current                         # show the current revision
uv run alembic revision -m "add regions"       # create an empty migration to fill in
uv run alembic downgrade -1                    # roll back one migration
```

Every migration needs a working `downgrade()`. `backend/tests/test_migrations.py` applies all
migrations to an empty database, checks that PostGIS and `pg_trgm` are present, rolls back to
nothing and applies again. It runs when `TEST_DATABASE_URL` is set (always in CI):

```bash
TEST_DATABASE_URL="$DATABASE_URL" uv run pytest tests/test_migrations.py
```

Use an empty database for this test, because it drops the extensions.

## Reference data

Regions, cities, borders and hubs live as CSV files in `backend/data/geography/`; see
`docs/data-sources.md` for sources and licences. After `make up` (migrations applied) load them
with `make load-geography`; running it again changes nothing. Database tests
(`tests/test_geography_db.py`, `tests/test_migrations.py`) need an **empty separate** database:

```bash
docker compose exec db createdb -U postupay postupay_test
export TEST_DATABASE_URL="postgresql+psycopg://postupay:<password>@127.0.0.1:5432/postupay_test"
```

## Importing the register of institutions

The list of colleges and universities comes from the Rosobrnadzor register of accredited
organisations (`docs/data-sources.md`). Download the XML file from
`isga.obrnadzor.gov.ru/accredreestr/opendata/` (a Russian address may be needed), keep it
**outside git** (the folder `data-samples/` is ignored) and import it:

```bash
make up && make load-geography                 # database, migrations, regions and cities
make ingest-registry FILE=data-samples/<file>.xml
```

or from the host, without Docker for the worker:
`cd ingestion && DATABASE_URL=... uv run python -m worker.cli ingest registry --file <file>`.
It takes about 25 seconds and prints the counts of added, updated and deactivated records and
the first rejections; every run is also stored in the tables `import_runs` and
`import_rejections`. Running it again on the same file changes nothing. A file with a different
structure stops the import before anything is written. The ingestion tests need the same
separate test database as the backend (see "Reference data" above); they apply the backend
migrations themselves.

## Front-end: design and demo data

- **Design source.** The screens come from the Claude Design export kept in `design/mockups/`
  (open `Main.dc.html` for the clickable prototype; `DesignSystem.dc.html` is the style sheet
  of components). Its stylesheet was ported to `frontend/src/styles/ds.css`, app layout lives in
  `frontend/src/styles/layout.css`. There is no Tailwind.
- **Demo data.** Until the API exists the screens read `frontend/src/data/fixtures.ts`. Institution
  and programme names are real, **every number is invented**. `frontend/src/data/api.ts` is the
  only module the screens call; the real API replaces its function bodies. The same applies to
  `frontend/src/lib/chance.ts`, which will move into the API.
- **Student data** is kept in `localStorage` (`postupay.profile`, `postupay.compare`) and never sent
  anywhere by the demo layer.
- **Map tiles** come from `VITE_TILE_URL` (default: the public OpenStreetMap server, fine for
  development only; production needs a tile provider and the matching content security policy).
- **Commands:** `npm test` (unit and screen tests), `npm run test:e2e` (browser tests incl.
  accessibility and the main flow), `npm run lighthouse` (budgets).

## Collecting admission data from institution websites

```
make ingest-admissions REGION=RU-KLU
```

The run goes through the institutions of one region that have a website: it finds their admission
pages, fetches them politely (robots.txt, a pause between requests to one site), skips pages whose
content did not change, and extracts passing scores, places, tuition and exam groups with a language
model. Every value is kept only if the page contains the quote the model gave for it. Records that
break a validation rule are stored unpublished and put in the review queue; a corrected figure keeps
its earlier value in `admission_stat_history`.

Settings in `.env`:

- `CRAWLER_CONTACT` (required): an address that site owners can write to. It goes into the
  User-Agent of every request, and the run refuses to start without it.
- `ANTHROPIC_API_KEY` (optional): without it the run only finds and fetches pages and reports how many
  wait for extraction.
- `EXTRACTION_TOKEN_LIMIT`: the most tokens one run may spend; when it is reached the rest is left for
  the next run.

The summary line at the end shows what happened: pages fetched and unchanged, institutions that need
a manual source (no admission page found), extractions done and failed, facts discarded for lack of a
matching quote, records queued for review, and tokens spent.
