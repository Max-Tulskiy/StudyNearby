# Proposal

## Why

Prioritising "your region first" needs reliable reference data: which regions exist, which cities belong to them, where those cities are, which regions border each other and which large centres count as "near" for a given region. Every location, catalog and map feature builds on it.

## What Changes

- Load reference data for Russian regions and cities (with coordinates).
- Store region adjacency (shared border) and manually designated "nearby hub" regions.
- Define proximity tiers 0-3 between a user's region and any institution's region, and the distance between two cities.

Out of scope: detecting where the user is (change `add-location-detection`), any institution data.

## Capabilities

### New Capabilities
- `geography`: regions, cities with coordinates, region adjacency and hubs, proximity tiers, city-to-city distance.

### Modified Capabilities

## Impact

- New reference tables and seed/import scripts in the backend.
- Provides the proximity function used by catalog, recommendation and map.
