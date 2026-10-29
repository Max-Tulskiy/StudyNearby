# Spec Delta

## Purpose

Determines which city the user lives in, by browser location, approximate network lookup or manual choice, while keeping the location out of server storage and always letting the user confirm or correct it.

## ADDED Requirements

### Requirement: Detection only on user action
The system SHALL request the browser's geolocation only after the user explicitly asks for automatic detection, and SHALL NOT request it when a page loads.

#### Scenario: First visit
- **WHEN** a first-time visitor opens the site
- **THEN** no browser location permission prompt appears
- **AND** a prompt offering "Определить автоматически" and "Выбрать город вручную" is shown

#### Scenario: User asks for detection
- **WHEN** the user presses "Определить автоматически"
- **THEN** the browser location permission prompt is shown

### Requirement: Coordinates to nearest city
The system SHALL convert browser coordinates to the nearest city of the reference list and SHALL discard the coordinates after the conversion.

#### Scenario: Successful detection
- **WHEN** the browser provides coordinates located in Обнинск
- **THEN** the detected city is "Обнинск, Калужская область"

#### Scenario: Coordinates not stored
- **WHEN** a detection request completes
- **THEN** the coordinates appear in no database record and no log line

### Requirement: Approximate fallback by network address
The system SHALL, when browser location is refused, unsupported or fails, try to infer an approximate city from the network address using a locally stored database, and SHALL NOT send the address to a third-party service or store it.

#### Scenario: Permission denied
- **WHEN** the user denies the browser location prompt
- **THEN** the system proposes a city inferred from the network address if the lookup succeeds
- **AND** marks it as "примерно" (approximate)

#### Scenario: Lookup finds nothing
- **WHEN** the network lookup yields no Russian city
- **THEN** the manual city picker opens

#### Scenario: Address not retained
- **WHEN** the lookup completes
- **THEN** the network address is not persisted in storage or logs

### Requirement: Manual city selection
The system SHALL let the user choose a city by typing, with autocomplete that tolerates typos, letter case, the letters "е" and "ё", and prefixes such as "г.".

#### Scenario: Typo
- **WHEN** the user types "Калга"
- **THEN** "Калуга, Калужская область" is among the suggestions

#### Scenario: Same name in several regions
- **WHEN** the user types a city name that exists in more than one region
- **THEN** each suggestion shows its region

#### Scenario: Region-level choice
- **WHEN** the user's city is not in the list
- **THEN** the user can choose only a region and the system works at region level

### Requirement: Confirmation and change
The system SHALL display the detected city before using it and SHALL provide a visible way to change it at any time.

#### Scenario: Confirm detected city
- **WHEN** a city has been detected
- **THEN** the user sees "Твой город: <city> — изменить" and can accept or change it

#### Scenario: Change later
- **WHEN** the user opens the location control from any page
- **THEN** the picker opens and the new choice replaces the old one for all later results

### Requirement: Browser-only persistence
The system SHALL remember the chosen city only in the user's browser storage and SHALL send it to the server only as a request parameter.

#### Scenario: Return visit
- **WHEN** the user returns in the same browser
- **THEN** the previously chosen city is used without asking again

#### Scenario: Server storage check
- **WHEN** the database is inspected after many users have chosen cities
- **THEN** it contains no table associating a city with a person, session or device

### Requirement: Usable without a location
The system SHALL remain fully usable when the user provides no location, treating the scope as the whole country without proximity ordering.

#### Scenario: Skip location
- **WHEN** the user chooses "Пропустить" in the location prompt
- **THEN** the catalog opens with all of Russia and no proximity ordering
- **AND** a hint offers to set a city
