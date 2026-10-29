# Tasks

## 1. Backend

- [ ] 1.1 Define the event schema with an allow-list of event types and fields; verify tests that unknown types and forbidden fields (coordinates, exact scores, addresses) are rejected or removed.
- [ ] 1.2 Implement `POST /api/events` storing coarse values only (score ranges, device class, browser family); verify tests that 78 is stored as 70-79 and that the full user-agent and network address are never persisted.
- [ ] 1.3 Implement the nightly aggregation and 90-day deletion job; verify a test with fixed dates where events older than 90 days are removed and daily counts remain.
- [ ] 1.4 Implement in-memory rate limiting; verify a test that no state is written to the database or logs and that limits apply.
- [ ] 1.5 Add a database-schema check that no analytics table has a person/device/session-persistent identifier; verify it passes and fails on a deliberate bad fixture.

## 2. Front-end

- [ ] 2.1 Implement the event sender with a per-tab random identifier and fire-and-forget behaviour; verify tests that failure is silent and the identifier is not persisted beyond the tab session.
- [ ] 2.2 Instrument page views, search, filters, match runs, compare adds, programme opens, outbound clicks and wizard steps; verify a Playwright test that these actions produce the expected events and that search text is absent.
- [ ] 2.3 Verify no third-party requests with a Playwright network assertion (only own origin and the tile provider).

## 3. Disclosure

- [ ] 3.1 Write the privacy page in plain Russian and link it from the footer of every page; verify a Playwright test that the link exists on each route.
- [ ] 3.2 Show aggregated counts in the review console usage view; verify a test that no session identifier is exposed.
- [ ] 3.3 Update `docs/privacy-design.md` with the final event list and retention; verify it matches the schema allow-list through a test that compares both.
