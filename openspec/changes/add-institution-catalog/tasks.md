# Tasks

## 1. API

- [ ] 1.1 Implement `GET /api/institutions` with scope, filters, search, paging (20) and proximity ordering; verify API tests for ordering across tiers, each scope, each filter and combined filters.
- [ ] 1.2 Add trigram-based search with normalisation; verify tests for typo, "е"/"ё" and abbreviation queries.
- [ ] 1.3 Implement `GET /api/institutions/{id}` and `GET /api/programs/{id}` with provenance fields and exam groups; verify tests for detailed, basic and exam-less programmes.
- [ ] 1.4 Add reference-list endpoints (`/api/subjects`, `/api/fields`, `/api/spheres`) and seed lists; verify the lists are non-empty and sorted.

## 2. Catalog UI

- [ ] 2.1 Build the catalog list with scope switch and incremental loading; verify a Playwright test that scrolling loads the next 20 items and switching scope changes the list.
- [ ] 2.2 Build the filter sheet for phones and filter panel for wide screens, synchronised with the page address; verify opening a copied address restores the same results.
- [ ] 2.3 Build the search box with debounce and suggestions; verify the typo scenario in a component test.
- [ ] 2.4 Build empty-state guidance showing how many results widening the scope would add; verify a component test.

## 3. Detail pages

- [ ] 3.1 Build the institution page with provenance and completeness indicators; verify tests for basic and detailed institutions.
- [ ] 3.2 Build the programme page with grouped exam requirements and "no entrance exams" case; verify component tests for both.
- [ ] 3.3 Add the 12-month stale-data warning; verify a unit test with fixed dates on both sides of the threshold.
- [ ] 3.4 Show the accreditation indicator from the register data and the open-day list; verify component tests for accredited, not-registered, future-only dates and the empty list.

## 4. Advice content

- [ ] 4.1 Write six articles as text files in `frontend/src/content/tips/`; verify each has the required fields and at most 800 words using a content-lint script in CI.
- [ ] 4.2 Build the article list and reader pages and the contextual links; verify a Playwright test opening an article from the list.
