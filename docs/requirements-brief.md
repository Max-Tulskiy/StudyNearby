English · [Русский](requirements-brief.ru.md)

# Plan: requirements for a university and college matching service → specification

## Context
Individual project (report `Отчеты/Отчет_Проект_ТульскаяЕС_v2`): a web service that helps high-school students choose a university or college, above all in their own region. The first technical description is in `Project/README.md` (Kaluga region only, data collected by hand).

The user's new requirements:
- the region is detected automatically (browser geolocation or another way); if that fails, the student enters the city;
- no personal data is stored, only basic anonymous logging of actions;
- before recommending anything, the site learns about the student: subjects and scores already taken or planned, inclinations;
- passing scores over several years for each programme, and the probability of admission this year;
- **coverage: all of Russia**; the data are stored locally and refreshed regularly from aggregators (if they have an API) or by parsing university and college websites;
- the interface is as convenient and modern as possible; the stack is not restricted.

Outcome of this stage: the full specification `Project/TZ.md` is written from this plan, and `Project/README.md` becomes its short overview.

---

## 1. What the site learns about the student (questionnaire before matching)
A step-by-step wizard: one card, one question, a progress bar, any step can be skipped. The profile is kept **only in the browser** (localStorage); it is sent with the matching request and not stored on the server.

| # | Question | Why |
|---|---|---|
| 1 | Where do you live? (auto-detection → confirm the city) | region priority |
| 2 | Your status: grade 8–9 / grade 10–11 / graduating this year / graduated earlier | after grade 9 colleges are offered, after grade 11 universities and colleges |
| 3 | Where do you want to go: university / college / not sure yet | level filter |
| 4 | Unified State Exam (EGE): **already taken** → subjects and scores; **planning** → subjects and expected scores (optional); don't know | matching by subjects, chance calculation |
| 5 | For a college: the average grade of the school certificate (if there is one) | chance for a college (certificate competition) |
| 6 | Individual achievements: certificate with honours, gold GTO badge, volunteering, the final essay, etc. (checkboxes) | up to +10 points to the total |
| 7 | Inclinations: a short test (12–20 "which is more interesting to you: A or B" questions) on E. A. Klimov's typology (person–technology / nature / person / sign / artistic image) → a profile of 5 scales | recommending fields of study; ties to the theory in chapter 1 (Klimov is in the bibliography) |
| 8 | Areas of interest (IT, medicine, engineering, teaching, economics, creative work…): choose 1–3 | refining the recommendations |
| 9 | Priorities: state-funded places only, a dormitory needed, mode of study, a cost limit, **willingness to move** (only my city / my region / neighbouring regions / all of Russia) | filters and sorting |

Deliberately **not asked**: full name, school, contacts, benefits and special admission rights (sensitive data).

## 2. Detecting the location
1. **Browser geolocation** (Geolocation API), asked for by an "Detect automatically" button, not on arrival. The coordinates are matched to the nearest city **on our server against a local table of cities**; no third-party service is called. The coordinates are neither stored nor logged.
2. **Fallback by IP**: a local offline GeoIP database (DB-IP Lite / MaxMind GeoLite2, updated monthly). The IP is used only in memory for the duration of the request.
3. **Manual entry**: a field with autocompletion over Russian cities and a region choice. Accurate to the city.
4. The result is always shown as "Your city: Yermolino, Kaluga region — change".

Proximity is ranked as before (own region → neighbouring regions → a large centre nearby → the rest). Within a level, by distance from the user's city (PostGIS).

## 3. Passing scores and the probability of admission
**Data per programme and year:** state-funded places (admission quota, KCP), the passing score (the lowest score admitted to a state-funded place, general competition), the average score of those admitted (if available), minimum scores per subject, the kind of measure (`ege_sum` / `attestat_avg`), the source.

**The student's score:** the sum over the programme's subjects (in an "either/or" group the best subject counts) plus individual achievements. If a subject's score is below the minimum: "not admitted to the competition".

**The chance model (simple and explainable at the defence):**
- forecast of this year's passing score = weighted average over the last 3–5 years (recent years weigh more), adjusted for the change in the number of state-funded places;
- spread σ = standard deviation of the passing scores over the years, but at least 5 points;
- chance P = Φ((student's score − forecast) / σ), where Φ is the normal distribution function;
- a category is shown: **high** (> 75 %), **medium** (40–75 %), **low** (< 40 %), with the percentage next to it;
- with fewer than 2 years of data only "above / below last year's passing score" is shown, without a percentage;
- a disclaimer is always visible: "an estimate from past years, not a guarantee".

**Validating the model (backtest):** predict year t from years t−3…t−1 and compare with the actual result (Brier score, share of correct categories). This material goes into chapter 2 of the report.

**Display:** each programme has a chart of passing scores by year, state-funded places by year and a "you are here" mark.

## 4. Data sources (as checked)
| Tier | Source | What it gives | Status |
|---|---|---|---|
| T1 | Rosobrnadzor open data: "Register of organisations providing education under state-accredited programmes" and "Register of licences" (obrnadzor.gov.ru/otkrytoe-pravitelstvo/opendata/7701537808-raoo/, …-fbdrl/) | every university, branch and college in Russia, addresses, accredited programmes with codes | the datasets exist; **check the format and structure at stage 0** (the page did not respond during the check) |
| T2 | HSE University admission quality monitoring (hse.ru/ege2025 and earlier years) | average EGE score of those admitted by university and field, ~815 universities, full-time | open data, no API; tables are loaded once a year; used for cross-checking and as a fallback |
| T3 | Aggregators: postupi.online, Ucheba.ru, Vuzopedia, Tabiturient, Yandex | programmes, passing scores over the years | **no public API found**; postupi.online blocks bots (robots.txt → 403). Parsing without permission breaks their terms, so **we write to them asking for access or an API**; no parsing without permission |
| T4 | Official university and college websites: the "Information about the educational organisation" section (one structure required by Rosobrnadzor) and the "For applicants" section (admission rules, quotas, enrolment orders, admission results) | places, exams, fees, dormitories, passing scores | the main source of detailed data |
| — | Gosuslugi "University admission online" | catalogue with scores | no open API found |
| — | Cities with coordinates: an open dataset (e.g. hflabs/city on GitHub) or OpenStreetMap; region adjacency from OSM borders, computed once | geosearch, proximity | check the dataset's licence |

### The collection pipeline (T4 for all of Russia)
1. **Discovery:** each organisation's website comes from the T1 register; the crawler finds the "Information…" and "For applicants" pages.
2. **Fetching:** httpx; Playwright for JavaScript sites. The crawler respects robots.txt, waits between requests, names itself in the User-Agent and gives a contact.
3. **Extraction:**
   - HTML tables: selectolax/pandas;
   - PDF: pdfplumber/camelot;
   - heterogeneous tables: **extraction through the Claude API** (claude-haiku-4-5 for bulk pages, claude-sonnet-5 for hard ones) into a strict JSON schema. Every field is tied to a fragment of the source.
4. **Validation:** a Pydantic schema and rules (field codes `NN.NN.NN`, scores 0–310 / 0–5, years, state-funded places ≥ 0); comparison with T2. Suspicious records go to a **manual review queue**.
5. **Publication:** a record gets the status `auto` or `reviewed`. The card shows the source, the date and the status ("checked by hand" / "collected automatically").

### Update schedule
- the T1 register: weekly (diff against the previous export: new and closed organisations);
- T4 pages: weekly content hash check; only changed pages are extracted again;
- the admission campaign (20 June to August): quota and admission result pages daily;
- the previous year's passing scores are fixed after admission ends (September);
- T2: yearly, after the monitoring is published;
- GeoIP: monthly.

Manual review priority: Kaluga region and its neighbours → large centres → the rest.

## 5. Logging without personal data
- Events: `page_view`, `search`, `filter_apply`, `match_run`, `compare_add`, `program_open`, `outbound_click`, `onboarding_step`.
- The identifier is a random anonymous `session_id` (not tied to a person, lives until the tab is closed).
- Recorded: time, event type, path, parameters (region and city: yes; scores: **only in ranges of 10**), device type, browser (family).
- **Not** recorded: IP (only in memory, for rate limiting), coordinates, exact scores, the full User-Agent.
- Kept for 90 days, after which only aggregates remain. The `/privacy` page describes what is collected.
- These data are used in the report for the trial run (how many matchings, which features are in demand).

## 6. Interface
- Mobile first, a PWA (installable on a phone), a dark theme, smooth transition animations.
- Bottom navigation on the phone: **Matching · Catalogue · Map · Compare · Profile**.
- The matching wizard (section 1) → the "Your selection" screen: programme cards with a coloured chance label, a mini chart of scores, proximity and state-funding labels; sorting "by chance / by proximity / by interest".
- Programme card: chart of scores by year, places, exams, fees, "you are here", an "add to comparison" button.
- Map: MapLibre GL with free vector tiles (OpenFreeMap or our own tile server; check the terms), markers grouped into clusters.
- Performance targets: LCP < 2.5 s on 4G, Lighthouse accessibility ≥ 90, contrast ≥ 4.5:1.
- Design: Tailwind CSS + shadcn/ui (Radix), Lucide icons, Framer Motion animations, Recharts charts.

## 7. Architecture and stack
- **Frontend:** React + TypeScript + Vite, TanStack Query, React Router, PWA (vite-plugin-pwa).
- **API:** Python, FastAPI, Pydantic, SQLAlchemy 2, Alembic.
- **Database:** PostgreSQL 16 + PostGIS (distances), pg_trgm (typo-tolerant search).
- **Data collector:** a separate Python service (httpx, Playwright, pdfplumber, Anthropic SDK); the task queue is a Postgres table (`FOR UPDATE SKIP LOCKED`), the scheduler APScheduler.
- **Admin panel:** the manual review queue, sources, collection statistics, log aggregates. Protected by a password and 2FA, for the administrator only.
- **Infrastructure:** Docker Compose, a VPS in Russia, Nginx, Let's Encrypt, nightly `pg_dump`, error monitoring (Sentry or GlitchTip).

The data model extends the schema in `Project/README.md` §4.3:
- `sources` and `fetches` (URL, hash, date, status);
- `extractions` (raw JSON, model, confidence);
- `review_queue`;
- `admission_stats` (instead of `passing_scores`: year, quota, passing, average, kind of measure, `source_id`, status);
- `events` (logs);
- `cities` with geometry.

## 8. Checking the sources before development
Download T1 and work out its structure, load the T2 tables, write to the aggregators, take apart the websites of 10 universities and 10 colleges by hand. The goal is to estimate what can really be extracted. If the data turn out to be unavailable, the specification is adjusted.

## 9. Risks
- University websites differ, and passing scores are often in PDFs → LLM extraction plus a manual review queue; incomplete records honestly show "no data".
- The aggregators do not give access → T4 stays the main source.
- A wrong chance forecast → categories instead of exact numbers, a disclaimer, a backtest.
- The cost of the Claude API for all of Russia → only changed pages are extracted; Haiku for bulk pages.

## After the plan is approved
1. Write `Project/TZ.md`: the full specification over sections 1–9: functional and non-functional requirements, data model, API, collection pipeline, logging, acceptance criteria.
2. Turn `Project/README.md` into a short overview linking to the specification.
3. Separately, a list of edits to the report: topic and goal (all of Russia with the region first), sections 2.3–2.4, and placeholders instead of invented results in 2.2, 2.5 and the conclusion.

## Verification
- The specification covers each of the user's requirements (geolocation + manual entry, no personal data + logging, a questionnaire with scores and inclinations, scores over the years + chance, all of Russia + updates, a modern interface), checked point by point against this plan.
- Checking the sources (section 8) confirms the real format of T1/T2 before development starts.
