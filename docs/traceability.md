English · [Русский](traceability.ru.md)

# Traceability: requirements brief → OpenSpec changes

Source: [requirements-brief.md](requirements-brief.md). Each row maps a requirement to the change and capability that specifies it. Changes marked "Harvester" live in the separate project that prepares the database (`../Harvester/openspec/changes/`).

| Brief § | Requirement | Change | Capability |
|---|---|---|---|
| user request | Detect location from the browser or another way | `add-location-detection` | `location` |
| user request | Manual city entry if detection fails (city precision) | `add-location-detection` | `location` |
| user request | No user data stored; only basic logging of actions | `add-location-detection`, `add-student-onboarding`, `add-analytics-logging` | `location`, `student-profile`, `analytics-logging` |
| user request | Convenient, modern interface for students | `bootstrap-platform` | `web-experience` |
| §1 | Wizard asking exam subjects and scores before recommending | `add-student-onboarding` | `student-profile` |
| §1 | Taken vs planned exams | `add-student-onboarding` | `student-profile` |
| §1 | Certificate average, individual achievements, priorities, relocation | `add-student-onboarding` | `student-profile` |
| §1 | Inclination test (Klimov types) and interest spheres | `add-student-onboarding` | `aptitude-test` |
| §1 | Excluded sensitive data | `add-student-onboarding` | `student-profile` |
| §2 | Browser geolocation → nearest city, coordinates discarded | `add-location-detection` | `location` |
| §2 | Offline geo-IP fallback, address in memory only | `add-location-detection` | `location` |
| §2 | Proximity tiers 0-3 and distance | `add-reference-geography` | `geography` |
| §2 | Ordering by tier then distance | `add-reference-geography`, `add-institution-catalog` | `geography`, `institution-catalog` |
| §3 | Passing scores for several years per programme | Harvester `add-admissions-ingestion` | `admission-statistics` |
| §3 | Student score and minimum subject checks | `add-admission-chance` | `admission-chance` |
| §3 | Forecast, probability, categories, disclaimer | `add-admission-chance` | `admission-chance` |
| §3 | Few years of history → no percentage | `add-admission-chance` | `admission-chance` |
| §3 | History chart with "you are here" | `add-admission-chance` | `admission-chance` |
| §3 | Backtest of the model | `add-admission-chance` | `admission-chance` |
| §3 | Eligibility by exam groups, ranking by chance/proximity/interest | `add-program-recommendation` | `program-recommendation` |
| §4 | All-Russia institution base from official registers (T1) | Harvester `add-registry-import` | `registry-import` |
| §4 | Source, date and status on every fact | Harvester `add-registry-import` | `data-provenance` |
| §4 | Institution-site crawling, extraction, validation (T4) | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §4 | HSE monitoring cross-check (T2) | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §4 | Aggregators (T3) only with permission | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §4 | Quarterly refresh schedule and September finalisation | Harvester `add-data-refresh` | `data-refresh` |
| §4 | Alerts on failures and stale data | Harvester `add-data-refresh` | `data-refresh` |
| §5 | Anonymous event log, forbidden fields, 90-day retention | `add-analytics-logging` | `analytics-logging` |
| §5 | Privacy page | `add-analytics-logging` | `analytics-logging` |
| §6 | Mobile-first, PWA, dark theme, bottom navigation | `bootstrap-platform` | `web-experience` |
| §6 | LCP and accessibility budgets | `bootstrap-platform` | `web-experience` |
| §6 | Catalog, filters, search, cards | `add-institution-catalog` | `institution-catalog` |
| §6 | Comparison of up to three items | `add-comparison-and-map` | `comparison` |
| §6 | Map with clusters | `add-comparison-and-map` | `map` |
| §6 | "How not to make a mistake" articles | `add-institution-catalog` | `guidance-content` |
| §7 | Review queue, audit, 2FA admin | Harvester `add-review-console` | `review-console` |
| user request | DevSecOps in GitHub Actions: static analysis (SAST) | `add-devsecops-pipeline` | `devsecops-pipeline` |
| user request | Composition analysis (SCA) of dependencies and images, licences, SBOM | `add-devsecops-pipeline` | `devsecops-pipeline` |
| user request | Dynamic analysis (DAST) of the running application | `add-devsecops-pipeline` | `devsecops-pipeline` |
| user request (implied) | Secret detection, gating policy, waivers, pipeline hardening, protected main | `add-devsecops-pipeline` | `devsecops-pipeline` |
| user request (implied) | Security properties the scanners verify (headers, cookies, errors, limits, CORS) | `add-devsecops-pipeline` | `web-security-baseline` |
| user request (implied) | Crawler cannot be abused to reach internal addresses | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §7 | Stack, containers, CI | `bootstrap-platform` (design/tasks) | — (not behaviour) |

## Differences from the approved plan

- `location` was split: reference data and proximity live in the new capability `geography` (change 2); detection and manual choice stay in `location` (change 4). Reason: two changes cannot both introduce one capability's purpose cleanly.
- `data-ingestion` was split into `registry-import` (T1 register, change 3) and `admissions-ingestion` (T4/T2, change 6), plus `data-provenance` and `admission-statistics`. Reason: separate lifecycles and testable boundaries.
- The budget-places adjustment of the forecast is in the model design with coefficient fixed at 0 until the backtest justifies it (the plan listed it as part of the forecast).
- A design document was added to `add-location-detection` (offline geo-IP and privacy handling).
