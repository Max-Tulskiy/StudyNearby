# «Поступай рядом» (working title)

Web service that helps Russian school students (grades 8-11) choose a university or college, showing institutions near their home first and estimating their chance of admission from previous years' passing scores. No personal data is stored on the server.

The project follows spec-driven development with [OpenSpec](https://github.com/Fission-AI/OpenSpec).

## Where things are

| Path | What |
|---|---|
| `openspec/config.yaml` | project context and rules for specs/tasks |
| `openspec/changes/` | 14 planned changes, each with proposal, spec deltas, tasks (and design where needed) |
| `openspec/specs/` | current specs (filled when changes are archived) |
| `docs/requirements-brief.md` | requirements brief the specs were derived from |
| `docs/traceability.md` | which change covers which requirement |
| `docs/tech-overview-v1.md` | first technical sketch (Kaluga-only, partly outdated) |

## Implementation order

1. `bootstrap-platform`
2. `add-devsecops-pipeline` — SAST, SCA, DAST, secret scanning in GitHub Actions; guards everything after it
3. `add-reference-geography`
4. `add-registry-import`
5. `add-location-detection`
6. `add-institution-catalog` — first usable product (nationwide catalog, nearest first)
7. `add-admissions-ingestion`
8. `add-review-console`
9. `add-data-refresh`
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
