# Spec Delta

## Purpose

Records what students do in the service in a way that cannot identify them, so that the service can be improved and its use reported, and tells users plainly what is recorded.

## ADDED Requirements

### Requirement: Fixed event list
The system SHALL record only the following events: page view, search, filter applied, match run, compare add, programme opened, outbound link click and wizard step completed.

#### Scenario: Unlisted event
- **WHEN** the front-end sends an event of a type not on the list
- **THEN** the server rejects it and stores nothing

### Requirement: Anonymous visit identifier
The system SHALL tag events with a random identifier generated for each browser tab session, SHALL NOT store it beyond the session, and SHALL NOT link it to any person, device or account.

#### Scenario: New tab session
- **WHEN** the user opens the site in a new tab session
- **THEN** a new random identifier is generated unrelated to earlier ones

#### Scenario: No cross-visit link
- **WHEN** the same person visits on two different days
- **THEN** the stored events share no identifier

### Requirement: Forbidden data
The system SHALL NOT record network addresses, coordinates, exact exam scores, the full user-agent string, free-text search text or any profile field, and SHALL drop such fields if a client sends them.

#### Scenario: Client sends a forbidden field
- **WHEN** an event contains a field named for coordinates or exact scores
- **THEN** the field is removed before storage

#### Scenario: Search text
- **WHEN** the user searches for "Бауман"
- **THEN** the stored event contains only the length of the query and the number of results

### Requirement: Coarse values only
The system SHALL record the student's region and city only at the level the student chose, scores only as ranges of ten points, and devices only as a class (phone, tablet, computer) and a browser family.

#### Scenario: Score range
- **WHEN** a match run is made with an exam score of 78
- **THEN** the event records the range 70-79

### Requirement: Retention and aggregation
The system SHALL delete raw events 90 days after they were recorded after turning them into daily aggregate counts, and SHALL keep aggregates without session identifiers.

#### Scenario: Ninety days later
- **WHEN** an event is older than 90 days
- **THEN** the raw event no longer exists
- **AND** the daily counts that included it remain

### Requirement: Rate limiting without identity
The system SHALL limit request rates using a short-lived in-memory counter that is not written to storage or logs.

#### Scenario: Restart
- **WHEN** the service restarts
- **THEN** no record of earlier client addresses exists anywhere

### Requirement: No third-party trackers
The system SHALL NOT load third-party analytics, advertising or tracking scripts and SHALL NOT set cookies for tracking.

#### Scenario: Network inspection
- **WHEN** the pages are loaded and their network requests are inspected
- **THEN** all requests go to the service itself or to the map tile provider

### Requirement: Privacy page
The system SHALL provide a page "Конфиденциальность" linked from every page footer that states in plain Russian what is recorded, what is not, where the profile is stored, how long events are kept and how to delete the local profile.

#### Scenario: Footer link
- **WHEN** a user views any page
- **THEN** a link to the privacy page is present in the footer

#### Scenario: Page content
- **WHEN** the privacy page is read
- **THEN** it lists the event types, the forbidden data, the 90-day retention and the way to clear browser data

### Requirement: Logging never blocks use
The system SHALL send events without delaying or breaking the interface, silently dropping them if sending fails.

#### Scenario: Server unreachable
- **WHEN** the event endpoint does not respond
- **THEN** the user interface continues to work and no error is shown
