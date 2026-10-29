# Proposal

## Why

Showing nearby institutions first only works if the service knows where the student lives. Asking the student to type a city on every visit is a poor experience, but silently tracking them is unacceptable. The service must detect the city automatically when allowed, fall back gracefully, and always let the student correct it, while never storing location on the server.

## What Changes

- Detect the user's city from the browser location (on explicit action) and map it to the nearest city in the local reference table.
- Fall back to an approximate lookup from the network address using an offline database when browser location is unavailable or refused.
- Provide a manual city picker with typo-tolerant autocomplete.
- Always show the detected city for confirmation and let the user change it; remember the choice only in the browser.

Out of scope: how the location is used for ordering (catalog and recommendation changes).

## Capabilities

### New Capabilities
- `location`: determining and confirming the user's city, automatically or manually, without server-side storage.

### Modified Capabilities

## Impact

- Front-end location widget and onboarding step.
- Backend endpoint for coordinates-to-city and network-address lookup; offline geo-IP database dependency.
- Privacy: coordinates and addresses are processed in memory only.
