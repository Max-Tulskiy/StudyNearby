English · [Русский](roadmap.ru.md)

# Implementation order

1. `bootstrap-platform`
2. `add-devsecops-pipeline` — SAST, SCA, DAST, secret scanning in GitHub Actions; guards everything after it
3. `add-reference-geography`
4. `add-registry-import` (in Harvester)
5. `add-location-detection`
6. `add-institution-catalog` — first usable product (nationwide catalog, nearest first)
7. `add-admissions-ingestion` (in Harvester)
8. `add-review-console` (in Harvester)
9. `add-data-refresh` (in Harvester)
10. `add-student-onboarding`
11. `add-program-recommendation`
12. `add-admission-chance`
13. `add-comparison-and-map`
14. `add-analytics-logging`
