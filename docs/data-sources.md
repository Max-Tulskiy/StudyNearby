# Data sources

Every reference dataset used by the service, where it comes from and under which licence.
Facts about institutions have their own sources and are described by the ingestion changes.

## Geography (change `add-reference-geography`)

| Data | Source | Licence | Redistribution |
|---|---|---|---|
| Federal subjects of Russia: names, ISO 3166-2 codes, shared borders | [Wikidata](https://www.wikidata.org) SPARQL (`wd:Q43263`, properties P300, P1566, P47) | CC0 1.0 | Allowed without conditions |
| Cities: Russian names, coordinates, population | [GeoNames](https://www.geonames.org) dump files | CC BY 4.0 | Allowed **with attribution**: the "Ещё" page and `/privacy` must name GeoNames |

The data is committed as CSV files in `backend/data/geography/`. The application never calls
these services: `backend/tools/build_geography.py` downloads them on demand and rewrites the
files, and a person reviews the resulting diff.

```bash
cd backend && uv run python -m tools.build_geography      # rebuild the CSV files
DATABASE_URL=... uv run python -m app.geography.loader    # load them into the database
```

### How the files are made

- `regions.csv`: the 89 federal subjects listed in Wikidata. The code is the ISO 3166-2 code;
  five regions that have none get a project code in the same style (`RU-CR`, `RU-DON`,
  `RU-LUG`, `RU-KHE`, `RU-ZAP`).
- `adjacency_wikidata.csv`: borders that Wikidata names **from both sides**. A border named
  from one side only is not trusted automatically (the source has errors, for example it lists
  Voronezh and Samara as neighbours); each such case is decided by hand in
  `adjacency_overrides.csv` together with a reason, and the build prints the list to review.
- `hubs.csv`: nearby centres that do not border a region (proximity tier 2), edited by hand.
  The first entry, Kaluga region to Moscow, is also a border in the data, so tier 1 applies;
  the entry stays because the requirement names it.
- `cities.csv`: populated places with at least 5 000 inhabitants plus all administrative
  centres down to district level, which have a Russian name written in Cyrillic in GeoNames
  (transliterations and stress marks are dropped). About 3 300 cities. A few small district
  centres with no Cyrillic name in GeoNames are therefore missing.
- For Sevastopol and the Donetsk, Luhansk, Zaporozhye and Kherson regions the cities are a
  hand-picked list in the build tool, which includes the regional capitals. A list entry can give
  the name to show and the GeoNames spelling or id to look up. Edit the list to change coverage.

### Known limits

- Cities of the Donetsk, Luhansk, Zaporozhye and Kherson regions are a short hand-picked list
  (9 to 19 per region), not everything above a population limit; institutions in other towns need an addition to the list.
- Sevastopol has the project code `RU-SEV`. A test checks that every region code starts with `RU-`.
- City coordinates are the settlement centre, not the campus address.
- Regions are the 89 subjects as used in Russian official registers.
