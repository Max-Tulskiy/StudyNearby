# Design

## Context

The service needs "your region first" ordering, so every other change depends on regions, cities, borders and a distance. No data is changed by users; the data changes a few times a year at most.

## Goals / Non-Goals

**Goals:**
- Reference data that is reproducible from public sources and reviewable as a diff.
- Proximity and distance as pure functions that are unit-tested without a database.

**Non-Goals:**
- Detecting the user's location (change `add-location-detection`).
- Region border geometry for the map.

## Decisions

- **Data is committed as CSV files; a tool rebuilds them.** The application never calls Wikidata or GeoNames, so start-up and tests need no network, and a data change is a visible diff. Alternative: fetch at start-up. Rejected: fragile and not reviewable.
- **Adjacency comes from Wikidata (property "shares border with"), not from computing polygon intersections.** Border polygons would need a large geometry dataset with the same licence questions and some geometry processing. Wikidata is CC0 and small. Because it contains errors, only borders named from both sides are accepted automatically; one-sided ones are decided by hand in an overrides file with a reason. Alternative: OSM polygons. Rejected for size and the ODbL share-alike obligation.
- **Region code is ISO 3166-2** (`RU-KLU`), the same code the front-end already uses. Five regions without one get project codes.
- **Cities come from GeoNames** joined to regions through the GeoNames identifier stored in Wikidata, which avoids matching by name.
- **Borders are stored once per direction**, so "neighbours of B" is a plain lookup and symmetry is checked by the validator.
- **Loader updates regions and cities by key and rewrites borders and hubs.** Later tables reference regions and cities, so they are never wiped.
- **Distance is computed in application code (haversine on a sphere)**; the generated PostGIS `geography` column with a spatial index is there for database-side "nearest city" queries in later changes. The two agree within a few hundred metres at these distances.
- **City search uses `pg_trgm`** on a normalised name ("е" equals "ё", lower case), with prefix matches ranked first.

## Risks / Trade-offs

- [Wikidata borders may change or be wrong] → both-sides rule, manual overrides with reasons, a test that Kaliningrad is the only region without neighbours.
- [GeoNames lacks cities of six regions] → documented in `docs/data-sources.md`; another source is needed before institutions there get a city.
- [CC BY attribution is easy to forget] → listed in the tasks of the screens that show credits.
