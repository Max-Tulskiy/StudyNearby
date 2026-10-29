# Proposal

## Why

Nothing exists yet. Every later change needs a runnable monorepo, a database with geospatial support, CI, and a front-end shell that already behaves like a modern mobile app. Fixing the experience baseline first (mobile layout, themes, navigation, performance, accessibility) keeps later screens consistent.

## What Changes

- Create the repository layout: `backend/` (API), `frontend/` (web app), `ingestion/` (data worker), `docs/`.
- Provide a one-command local environment (containers for the database, API, front-end, worker).
- Set up the database with geospatial and fuzzy-search extensions and a migration mechanism.
- Set up continuous integration: lint, type-check, unit tests for every part.
- Build the front-end shell: design tokens, light/dark themes, bottom navigation with five destinations, installable PWA, standard loading/empty/error states, Russian localisation.

Out of scope: any business feature (catalog, matching, data collection); these arrive in later changes.

## Capabilities

### New Capabilities
- `web-experience`: cross-cutting user-experience requirements (responsive mobile-first layout, navigation, themes, installability, performance and accessibility budgets, standard data states).

### Modified Capabilities

## Impact

- New top-level directories and tooling configuration.
- Establishes the performance and accessibility budgets that every later change must respect.
