# Spec Delta

## Purpose

Provides the geographic reference data and calculations that decide how close an institution is to a user: regions, cities with coordinates, neighbouring regions, nearby hubs, proximity tiers and distances.

## ADDED Requirements

### Requirement: Regions and cities reference data
The system SHALL hold a list of the regions of Russia and a list of cities, each city belonging to exactly one region and having geographic coordinates.

#### Scenario: Look up a city
- **WHEN** the system looks up the city "Калуга"
- **THEN** it returns the region "Калужская область" and the coordinates of the city

#### Scenario: Unknown name
- **WHEN** the system looks up a name that is not in the list
- **THEN** it returns no result instead of the closest unrelated city

### Requirement: Region adjacency
The system SHALL store which regions share a land border and SHALL treat the relation as symmetric.

#### Scenario: Symmetric relation
- **WHEN** region A is recorded as bordering region B
- **THEN** a query for the neighbours of B includes A

#### Scenario: Data check
- **WHEN** the adjacency data is loaded
- **THEN** a validation step fails if any region has no neighbour and is not marked as an island or exclave

### Requirement: Nearby hubs
The system SHALL allow an administrator to designate, per region, additional large centres that students there consider reachable although the region does not border them.

#### Scenario: Designated hub
- **WHEN** region A lists region H as a hub
- **THEN** institutions in H are treated as nearby for students of A

### Requirement: Proximity tiers
The system SHALL assign every pair of user region and institution region a proximity tier: 0 for the same region, 1 for a bordering region, 2 for a designated hub, and 3 for everything else, using the lowest tier when several rules apply.

#### Scenario: Same region
- **WHEN** the user's region is Калужская область and the institution is in Обнинск
- **THEN** the tier is 0

#### Scenario: Bordering region
- **WHEN** the user's region is Калужская область and the institution is in Тула
- **THEN** the tier is 1

#### Scenario: Several rules apply
- **WHEN** a region is both a neighbour and a designated hub
- **THEN** the tier is 1

#### Scenario: Far region
- **WHEN** the institution is in a region that neither borders nor is a hub of the user's region
- **THEN** the tier is 3

### Requirement: City distance
The system SHALL compute the great-circle distance in kilometres between two cities.

#### Scenario: Known pair
- **WHEN** the distance between Калуга and Обнинск is requested
- **THEN** the result is within 1 km of the true great-circle distance between their coordinates

#### Scenario: Missing coordinates
- **WHEN** one city has no coordinates
- **THEN** the distance is reported as unknown and not as zero

### Requirement: Ordering within a tier
The system SHALL order institutions of equal tier by distance from the user's city when it is known, and by name otherwise.

#### Scenario: City known
- **WHEN** the user's city is known and two institutions share a tier
- **THEN** the nearer one is ordered first

#### Scenario: City unknown
- **WHEN** only the user's region is known and two institutions share a tier
- **THEN** they are ordered alphabetically by name
