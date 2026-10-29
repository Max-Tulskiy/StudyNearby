# Tasks

## 1. Profile model and storage

- [ ] 1.1 Define the profile schema (types, bounds) and a versioned browser-storage wrapper; verify unit tests for round trip, validation bounds (105 rejected, 4.6 accepted) and schema-version migration.
- [ ] 1.2 Implement the individual-achievements list and the 10-point cap; verify a unit test with achievements adding up to more than 10.
- [ ] 1.3 Implement reset and the "delete my data" action; verify a test that browser storage has no profile keys afterwards.

## 2. Wizard

- [ ] 2.1 Build the wizard shell (one question per screen, progress, back, skip); verify a component test for skip and back with answer retention.
- [ ] 2.2 Build the status, desired-level and relocation steps; verify Playwright test of a complete run on a 360 px viewport.
- [ ] 2.3 Build the exam-subjects step with taken versus planned and score entry; verify component tests for taken, planned with score, planned without score.
- [ ] 2.4 Build the certificate-average, achievements, interest-sphere and priorities steps; verify component tests for each.
- [ ] 2.5 Add progress persistence and resume; verify a Playwright test that reloads the page mid-wizard.
- [ ] 2.6 Review the question list against the "sensitive data excluded" requirement; verify with a test that scans wizard field names for a deny-list.

## 3. Aptitude test

- [ ] 3.1 Write the question set (12-20 pairs) and the type-to-sphere mapping in a data file with the coverage property; verify a test that every type appears equally often.
- [ ] 3.2 Implement scoring with top-two and tie handling; verify unit tests for clear leader, tie and all-equal answers.
- [ ] 3.3 Build the test screens and result screen with the disclaimer and the confirmation of suggested spheres; verify a component test that spheres are added only after acceptance.
- [ ] 3.4 Document sources and limits of the test in `docs/aptitude-test.md`, citing the classification used; verify the document is linked from the result screen.
