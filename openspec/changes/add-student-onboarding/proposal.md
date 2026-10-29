# Proposal

## Why

Good recommendations and honest admission chances depend on what the student knows about themselves: exams taken or planned and the scores, the certificate average, achievements, interests and priorities. Collecting this must feel light (a short guided flow, every step skippable) and must not create a personal-data store: everything stays in the student's browser.

## What Changes

- A step-by-step profile wizard, one question per screen.
- A short vocational-inclination test based on the five types of E. A. Klimov's classification, producing suggested spheres of interest.
- Browser-only storage with reset and resume.

Out of scope: using the profile for recommendations (next changes).

## Capabilities

### New Capabilities
- `student-profile`: collecting, validating, storing (browser only) and clearing the student's profile.
- `aptitude-test`: short inclination test and mapping of results to spheres of interest.

### Modified Capabilities

## Impact

- Front-end wizard, test content and scoring logic.
- No new server storage; the profile is sent only as parameters of recommendation requests.
