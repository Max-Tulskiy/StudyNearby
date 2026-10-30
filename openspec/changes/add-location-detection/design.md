# Design

## Context

Depends on `add-reference-geography` (cities with coordinates and a spatial index). Privacy rules come from `openspec/config.yaml`: no server-side storage of location, no log of coordinates or network addresses.

## Goals / Non-Goals

**Goals:**
- Fast, privacy-preserving detection with a manual fallback that always works.

**Non-Goals:**
- Street-level precision; city level is enough.

## Decisions

- **Reverse geocoding by local spatial query:** `ORDER BY location <-> point LIMIT 1` over the reference cities. No external geocoder, so coordinates never leave the server.
- **Approximate fallback:** offline GeoLite2-style city database loaded into the API process, refreshed quarterly by `add-data-refresh`. Lookup uses the connection's address in memory only. Behind a proxy the trusted forwarded header is used; the value is never written to logs (log formatter drops it).
- **Rate limiting** uses an in-memory counter keyed by a hash that is rotated daily, so no stable identifier is stored.
- **Autocomplete:** `pg_trgm` similarity on a normalised name column (lower-cased, "ё"→"е", prefixes like "г.", "пос." stripped), ties broken by population.
- **API:** `POST /api/location/resolve` (body: coordinates) and `GET /api/location/approx` return a city or `null`; both set `Cache-Control: no-store`.
- **Front-end:** a single `useLocation` hook owns the state machine (unknown → detecting → proposed → confirmed) and persists only `confirmed` to localStorage.

## Risks / Trade-offs

- [GeoIP is inaccurate, mobile networks often resolve to the wrong city] → always shown as "примерно" and requires confirmation.
- [Nearest city may be a different settlement than the real home] → confirmation step and easy change.
- [Proxy header spoofing affects fallback only] → harmless; only a suggested city is influenced.
