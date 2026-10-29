# Tasks

## 1. Comparison

- [ ] 1.1 Implement the compare-list store (max three, same kind, browser storage); verify unit tests for fourth item, mixed kinds and persistence.
- [ ] 1.2 Implement `GET /api/compare` for institutions and programmes; verify API tests for both kinds and for an unknown id.
- [ ] 1.3 Build add/remove controls with the count in navigation; verify a Playwright test adding from the catalog.
- [ ] 1.4 Build the comparison table with difference highlighting and "нет данных"; verify component tests for highlighted and unhighlighted rows.
- [ ] 1.5 Make the table usable at 360 px with a sticky first column; verify a Playwright test at that width.
- [ ] 1.6 Add the chance row when the profile allows it, including the disclaimer; verify a component test with and without a complete profile.
- [ ] 1.7 Build the empty state; verify a component test.

## 2. Map

- [ ] 2.1 Choose the map library and tile source, record their licences and usage limits in `docs/data-sources.md`; verify the licences allow the planned use.
- [ ] 2.2 Implement `GET /api/map` returning id, name, type, city and coordinates for the current filters, plus the count of institutions without coordinates; verify API tests with filters and omitted institutions.
- [ ] 2.3 Build the map with clustering and initial view logic; verify a Playwright test for the known-city and unknown-location views.
- [ ] 2.4 Build marker summaries with type styles not relying on colour; verify a component test and a contrast check.
- [ ] 2.5 Build the list-view alternative and the "без точки на карте" notice; verify a Playwright test switching views.
