# Tasks

## 1. Data model and sources

- [ ] 1.1 Choose and record sources (with licences) for the region list, city list with coordinates and region borders in `docs/data-sources.md`; verify each licence permits redistribution inside the project.
- [ ] 1.2 Add migrations for regions, cities (with a geography point column and a spatial index), region adjacency and hubs; verify the migration applies and rolls back cleanly in CI.

## 2. Loading data

- [ ] 2.1 Write the loader script for regions and cities; verify with a test that "Калуга" resolves to "Калужская область" with plausible coordinates and that rerunning the loader creates no duplicates.
- [ ] 2.2 Derive region adjacency from border geometry (or an equivalent verified dataset) and load it symmetrically; verify with a test that Калужская область borders Тульская область and that the relation is symmetric.
- [ ] 2.3 Add the hub seed file (initially Калужская область → Москва, check each entry against border data) ; verify the loader rejects hubs that reference unknown regions.
- [ ] 2.4 Add data validation (no region without neighbours unless marked island/exclave, every city has a region); verify it fails on a deliberately broken fixture.

## 3. Proximity logic

- [ ] 3.1 Implement the proximity-tier function; verify unit tests for tiers 0, 1, 2, 3 and the "lowest tier wins" case.
- [ ] 3.2 Implement city distance and in-tier ordering; verify tests for known pair distance, unknown coordinates and the two ordering modes.
- [ ] 3.3 Expose `GET /api/regions`, `GET /api/regions/{code}/cities` and `GET /api/cities?q=`; verify API tests including typo-tolerant search such as "Калга" returning "Калуга".
