# Spec Delta

## Purpose

Shows where institutions are located so that students can judge distance and discover options in their area.

## ADDED Requirements

### Requirement: Institutions on a map
The system SHALL show institutions as markers on a map, grouping close markers into clusters that show their count and expand when the user zooms in.

#### Scenario: Dense area
- **WHEN** many institutions are within the same screen area
- **THEN** they are shown as a cluster with the number of institutions

#### Scenario: Zooming
- **WHEN** the user zooms into a cluster
- **THEN** it splits into smaller clusters or single markers

### Requirement: Respect current filters
The system SHALL show only the institutions that match the current catalog filters and scope.

#### Scenario: Filter applied
- **WHEN** the user filters for colleges with a dormitory and opens the map
- **THEN** only matching institutions are shown

### Requirement: Initial view
The system SHALL centre the map on the user's city or region when known and on the whole of Russia otherwise.

#### Scenario: Known city
- **WHEN** the user's city is Калуга
- **THEN** the map opens centred on Калуга at a zoom showing the surrounding region

#### Scenario: Unknown location
- **WHEN** the location is unknown
- **THEN** the map shows all of Russia

### Requirement: Marker summary
The system SHALL show a short summary with name, type, city and a link to the institution page when a marker is selected, and SHALL distinguish institution types by marker style that does not rely on colour alone.

#### Scenario: Select marker
- **WHEN** the user taps a marker
- **THEN** a summary card appears with name, type, city and a link to the full page

### Requirement: Accessible alternative
The system SHALL offer a list view of the same institutions as an alternative to the map.

#### Scenario: Switch to list
- **WHEN** the user switches to the list view
- **THEN** the same filtered institutions appear as a list ordered by proximity

### Requirement: Institutions without coordinates
The system SHALL omit institutions lacking coordinates from the map and state how many were omitted.

#### Scenario: Omitted items
- **WHEN** three of the matching institutions have no coordinates
- **THEN** the map shows the others and the notice "3 без точки на карте" with a link to the list
