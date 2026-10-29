# Tasks

## 1. Matching logic

- [ ] 1.1 Implement exam-group eligibility with missing-group reporting; verify unit tests for alternative subject, missing group, and exam-less programmes.
- [ ] 1.2 Implement minimum-score check with unknown-score handling; verify unit tests for 38 vs 40, equal to minimum and unknown.
- [ ] 1.3 Implement entry-level and desired-level filtering; verify unit tests for grade 9, grade 11 university-only, and undecided.
- [ ] 1.4 Implement priority filters and relocation scope; verify unit tests for budget only, dormitory, form, tuition cap and each scope.

## 2. Ranking and explanations

- [ ] 2.1 Implement the interest-sphere match using the field-to-sphere mapping; verify a unit test with known fields and spheres.
- [ ] 2.2 Implement ranking with the three selectable primary orders (chance slot ignored when unavailable); verify unit tests of each order.
- [ ] 2.3 Implement reason generation in Russian; verify snapshot tests of reasons for sample profiles.
- [ ] 2.4 Implement relaxation advice with counts; verify a test on an over-restricted profile.

## 3. API and screen

- [ ] 3.1 Implement `POST /api/match` as a stateless endpoint excluded from request-body logging; verify a test that nothing is stored and the body is absent from logs.
- [ ] 3.2 Build the "Подбор" results screen with cards, order switch, reasons and relaxation suggestions; verify a Playwright test from wizard end to results on 360 px.
- [ ] 3.3 Add the partial-profile hints; verify a component test for the no-scores case.
