English · [Русский](README.ru.md)

# «Поступай рядом» (working title)

Web service that helps Russian school students (grades 8-11) choose a university or college, showing institutions near their home first and estimating their chance of admission from previous years' passing scores. There are no accounts: the student's profile and scores stay in the browser, and the server keeps only a 7-day request log without the student's location.

The project follows spec-driven development with [OpenSpec](https://github.com/Fission-AI/OpenSpec).

The documentation is in English; each document has a Russian translation next to it (`*.ru.md`).
When they differ, the English one is the reference.

## Quick start

Needs Docker Desktop, Node.js 24 and [uv](https://docs.astral.sh/uv/).

```bash
cp .env.example .env                       # then change POSTGRES_PASSWORD
docker compose up --build -d --wait        # db, api, frontend
make restore-db FILE=../Database-raw/postupay-2026-11-07.dump   # the prepared database
open http://127.0.0.1:5173
make install                               # dependencies of backend and frontend
make check                                 # lint, types, unit tests, build
```

More in [docs/development.md](docs/development.md).

The database is prepared by a separate project, **Harvester** (`../Harvester`): schema,
reference geography, the register of institutions and admission data. This project only reads it.

## Where things are

| Path | What |
|---|---|
| `openspec/config.yaml` | project context and rules for specs/tasks |
| `openspec/changes/` | planned changes of the product (the data changes are in Harvester), each with proposal, spec deltas, tasks (and design where needed) |
| `openspec/specs/` | current specs (filled when changes are archived) |
| `docs/requirements-brief.md` | requirements brief the specs were derived from |
| `docs/traceability.md` | which change covers which requirement |
| `docs/tech-overview-v1.md` | first technical sketch (Kaluga-only, partly outdated) |

## Implementation order

1. `bootstrap-platform`
2. `add-devsecops-pipeline` — SAST, SCA, DAST, secret scanning in GitHub Actions; guards everything after it
3. `add-reference-geography`
4. `add-registry-import` (in Harvester)
5. `add-location-detection`
6. `add-institution-catalog` — first usable product (nationwide catalog, nearest first)
7. `add-admissions-ingestion` (in Harvester)
8. `add-review-console` (in Harvester)
9. `add-data-refresh` (in Harvester)
10. `add-student-onboarding`
11. `add-program-recommendation`
12. `add-admission-chance`
13. `add-comparison-and-map`
14. `add-analytics-logging`

## Working with OpenSpec

The CLI is run without a global install:

```bash
npx @fission-ai/openspec list            # changes and task progress
npx @fission-ai/openspec validate --all --strict
```

In Claude Code use `/opsx:apply <change>` to implement a change task by task, and `/opsx:archive <change>` when it is done (specs then move to `openspec/specs/`).
