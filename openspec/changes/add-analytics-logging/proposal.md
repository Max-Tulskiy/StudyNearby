# Proposal

## Why

The project needs evidence of how students use the service (for improvement and for the project report) but must not become a surveillance tool. A small, anonymous event log with strict rules about what may be recorded, a short retention period and an honest privacy page gives usage insight without personal data.

## What Changes

- A fixed list of anonymous usage events.
- A random per-visit identifier that is not linked to a person.
- Rules forbidding sensitive fields and coarsening scores.
- Retention of 90 days for raw events, then aggregation.
- A public privacy page.

Out of scope: third-party analytics, advertising, cross-visit tracking.

## Capabilities

### New Capabilities
- `analytics-logging`: anonymous event logging, retention, aggregation and privacy disclosure.

### Modified Capabilities

## Impact

- Front-end event sender, backend event endpoint and tables, nightly aggregation job.
- Privacy page and footer link.
