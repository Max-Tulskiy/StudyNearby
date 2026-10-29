# Spec Delta

## Purpose

Lets users browse, search and filter all institutions and programmes in the system, ordered by closeness to their location, and read an institution's details with clear indication of how complete and how fresh the data is.

## ADDED Requirements

### Requirement: Proximity-ordered listing
The system SHALL list institutions ordered by proximity tier to the user's region, then by distance from the user's city when known, then by data completeness (detailed before basic), then by name.

#### Scenario: Nearest first
- **WHEN** a user in Калужская область opens the catalog
- **THEN** institutions of Калужская область appear before those of bordering regions, which appear before the rest

#### Scenario: No location
- **WHEN** the user's location is unknown
- **THEN** institutions are ordered by data completeness, then by name

### Requirement: Search scope switch
The system SHALL offer three scopes: own region only, own region plus nearby regions (tiers 0 to 2), and all Russia, with "own region plus nearby" as the default when a location is known.

#### Scenario: Default scope
- **WHEN** a user with a known region opens the catalog for the first time
- **THEN** the scope "Мой регион и соседние" is selected

#### Scenario: Narrowing scope
- **WHEN** the user selects "Только мой регион"
- **THEN** only institutions of the user's region are listed

### Requirement: Filters
The system SHALL filter institutions and programmes by type, region, city, field of study, required exam subjects, entry level (after grade 9 or grade 11), study form, availability of budget places and availability of a dormitory.

#### Scenario: Combine filters
- **WHEN** the user selects type "колледж", entry level "после 9 класса" and "есть общежитие"
- **THEN** only institutions matching all three are listed

#### Scenario: Shareable state
- **WHEN** filters are applied
- **THEN** the address of the page reflects them, and opening that address elsewhere shows the same filtered list

### Requirement: Typo-tolerant search
The system SHALL search institutions and programmes by name, abbreviation or city and SHALL tolerate small typos and the letters "е" and "ё" as equal.

#### Scenario: Typo in name
- **WHEN** the user searches "Бауман Калуга"
- **THEN** the Kaluga branch of the Bauman university is in the results

#### Scenario: Abbreviation
- **WHEN** the user searches "МГТУ"
- **THEN** institutions whose name or abbreviation contains it are listed

### Requirement: Incremental loading
The system SHALL load the list in pages of 20 items and SHALL load the next page when the user reaches the end of the list.

#### Scenario: Scrolling
- **WHEN** the user scrolls to the end of the first 20 results and more exist
- **THEN** the next 20 are appended without reloading the page

### Requirement: Institution page
The system SHALL show for each institution its name, type, parent institution for branches, city and address, website, dormitory information, the list of its programmes, and indicators for source, retrieval date and verification status.

#### Scenario: Detailed institution
- **WHEN** a user opens an institution with collected admission data
- **THEN** its programmes are listed with entry level, form, budget places and tuition where known

#### Scenario: Basic institution
- **WHEN** a user opens an institution with only register data
- **THEN** a notice "Подробные данные пока не собраны" and a link to the official website are shown

### Requirement: Programme page
The system SHALL show for each programme its code, name, level, entry level, study form, duration, exam requirements grouped as "any one of", budget places, tuition and the professions it leads to, each value only when known.

#### Scenario: Alternative exams
- **WHEN** a programme requires Russian, mathematics and either physics or informatics
- **THEN** the page shows the third requirement as "физика или информатика"

#### Scenario: Programme without exams
- **WHEN** a college programme is admitted by certificate average only
- **THEN** the page states "Вступительных испытаний нет, конкурс по среднему баллу аттестата"

### Requirement: Empty results guidance
The system SHALL, when a search yields no results, state this and offer to widen the scope or remove the most restrictive filter.

#### Scenario: Nothing in own region
- **WHEN** a filter combination returns nothing within the user's region
- **THEN** the page offers to include nearby regions and shows how many matches that would add

### Requirement: Stale data warning
The system SHALL mark any data group older than 12 months as possibly outdated.

#### Scenario: Old data
- **WHEN** a programme's admission figures were retrieved more than 12 months ago
- **THEN** the page shows "Данные могли устареть" next to them

### Requirement: Accreditation indicator
The system SHALL show on the institution page whether the institution is in the register of accredited organisations, using data from the official register.

#### Scenario: Accredited institution
- **WHEN** the institution is present in the register of accredited organisations
- **THEN** the page shows "Аккредитация действует"

#### Scenario: Not in the register
- **WHEN** the institution is not present in the register
- **THEN** no accreditation claim is shown

### Requirement: Open days
The system SHALL show upcoming open days on the institution page and in one list ordered by date, with institutions of the student's region first for the same date.

#### Scenario: Upcoming dates only
- **WHEN** an institution has open days in the past and in the future
- **THEN** only the future ones are shown

#### Scenario: No dates
- **WHEN** no upcoming open day is known
- **THEN** the list states that there are no dates yet and the institution page shows no open-day block
