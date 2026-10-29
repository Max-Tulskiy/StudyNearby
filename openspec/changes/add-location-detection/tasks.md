# Tasks

## 1. Backend

- [ ] 1.1 Implement `POST /api/location/resolve` (coordinates → nearest city, `Cache-Control: no-store`); verify API tests for coordinates in Обнинск, in a remote area and outside Russia (returns no city).
- [ ] 1.2 Add the offline geo-IP database loader and `GET /api/location/approx`; verify tests with fixed test addresses and with an unknown address (returns null).
- [ ] 1.3 Add a log filter that removes coordinates and client addresses; verify a test that sends both and asserts neither appears in captured logs.
- [ ] 1.4 Implement the typo-tolerant name normalisation and the city search ranking; verify tests for "Калга", "Орёл"/"Орел", "г. Калуга" and ambiguous names.

## 2. Front-end

- [ ] 2.1 Build the `useLocation` state machine and browser-storage persistence; verify unit tests for each transition and that nothing is persisted before confirmation.
- [ ] 2.2 Build the first-visit prompt (detect / choose manually / skip) with no permission request on load; verify with Playwright that no geolocation prompt occurs until the button is pressed.
- [ ] 2.3 Build the manual picker with autocomplete and region disambiguation; verify component tests for the typo and same-name scenarios.
- [ ] 2.4 Build the confirmation line "Твой город: … — изменить" and the persistent location control in the header; verify a Playwright test of changing the city from another page.

## 3. Privacy check

- [ ] 3.1 Add an automated check that fails if any table has a column named like a coordinate, address or session-location; verify it passes on the schema and fails on a deliberate bad fixture.
- [ ] 3.2 Document the location data flow in `docs/privacy-design.md`; verify the document matches the code paths reviewed in tasks 1.1-1.3.
