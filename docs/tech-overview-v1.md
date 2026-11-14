English · [Русский](tech-overview-v1.ru.md)

# «Поступай рядом» (Study Nearby): technical description of the web service

> Working title. The web service helps students in grades 8–11 choose a university or college. It shows the institutions of **the student's region** first, then those of neighbouring regions, then the rest.

The document describes the product of the individual project "Developing a web service that organises data on regional universities and colleges to reduce the risk of students' mistaken career self-determination" (sections 2.3–2.4 of the report).

---

## 1. Goal and scope of the product

**The service's task:** gather information about universities, branches and colleges in one place, let users filter and compare them, and suggest fields of study that suit a student's chosen subjects and interests. Institutions close to home come first.

**Users:**
- students in grades 8–11 (the main users; mostly on a phone);
- class teachers and school psychologists (career guidance lessons);
- parents.

**In the first version:**
- choosing a region and sorting the results as "own region → neighbouring → the rest";
- a catalogue of institutions with cards;
- filters and search;
- comparing 2–3 institutions or programmes;
- matching programmes by EGE subjects and interests;
- a map;
- a "How not to make the wrong choice" section.

**NOT included (limits):**
- registration, personal accounts, reviews: the service collects no personal data;
- detailed data for all of Russia: this cannot be collected by hand within a school year (see section 4);
- submitting applications and calculating admission chances.

---

## 2. Region priority: how it works

### 2.1 Detecting the user's region
1. On the first visit a "Where do you live?" dialog asks for the region; the city is optional.
2. The choice is saved in the browser's `localStorage`; it reaches the server only as a request parameter.
3. The region can be changed in the site header at any time.
4. Optional: a region hint from browser geolocation (only with the user's permission; the coordinates are not stored).

### 2.2 Proximity levels
Each institution gets a "proximity level" relative to the user's region:

| Level | What it is | Example for the Kaluga region |
|---|---|---|
| 0 | own region | Kaluga, Obninsk, Yermolino |
| 1 | a neighbouring region (shared border) | Moscow, Tula, Oryol, Bryansk, Smolensk regions |
| 2 | a large centre nearby (set by hand) | Moscow (city) |
| 3 | the rest of Russia | everything else |

Region adjacency is kept in a separate `region_neighbors` table, filled once. Level 2 exists because the city of Moscow does not border the Kaluga region, yet it is a real option for Kaluga students.

### 2.3 Sorting the results
Catalogue results are sorted by:

1. proximity level (ascending);
2. if the user's city is known and the institution has coordinates, the distance to the city;
3. completeness of the data (institutions with a detailed card first);
4. name.

A switch above the catalogue: **"Only my region" / "My region and neighbours" / "All of Russia"**. "My region and neighbours" is the default.

---

## 3. Functional requirements

### 3.1 Catalogue
- A list of cards: name, type, city, proximity level ("in your region", "in a neighbouring region"), number of programmes, whether there are state-funded places and a dormitory.
- Loaded in pages of 20.
- Search by institution and programme name.

### 3.2 Filters
- type: university / university branch / college / technical school;
- region and city;
- field (group of programmes), e.g. "Computer science and engineering";
- EGE subjects;
- admission after grade 9 or grade 11;
- mode of study;
- state-funded places available;
- dormitory available.

The filter state is reflected in the address bar (`?type=college&base=9&budget=1`) so a link can be shared.

### 3.3 Institution card
- general information: name, type, parent university (for a branch), address, website, dormitory;
- the list of programmes: code, name, level, mode, duration, state-funded and paid places, fee, entrance exams, passing score of past years;
- the professions a programme leads to;
- open days;
- **the date the data were last updated** and a link to the source, mandatory on every card;
- a "Detailed data not collected yet" note for institutions from the basic list.

### 3.4 Comparison
- Up to 3 institutions or up to 3 programmes can be added to the comparison (a button on the card).
- The comparison list is kept in `localStorage`.
- The comparison table: rows are parameters, columns are the items; differing values are highlighted.
- On a phone the table scrolls horizontally, with the first column fixed.

### 3.5 Matching by subjects and interests
1. The student ticks the EGE subjects they take or plan to take (or "admission after grade 9").
2. Ticks 1–3 areas of interest (IT, medicine, engineering, teaching, economics, etc.).
3. The service shows the programmes open to the chosen subjects, sorted by:
   - the region's proximity level;
   - the number of matching areas of interest.

**The matching rule.** Entrance exams are stored in groups. Within a group any one subject is enough; every group must be covered. For example:
- group 1: Russian;
- group 2: mathematics;
- group 3: physics **or** computer science.

A programme matches if every group contains at least one subject the student chose.

### 3.6 Map
- An OpenStreetMap map (Leaflet library), centred on the user's region by default.
- Institution markers, coloured by type; a tap shows a short card with a link to the full one.
- Follows the catalogue's current filters.

### 3.7 "How not to make the wrong choice"
- 6–10 short articles: typical mistakes (following friends, chasing prestige, mistaking a favourite subject for a profession), how to read admission rules, what targeted training is, how to go on to university after a college, etc.
- The articles live in the repository as Markdown files and are served to the frontend without a database.

---

## 4. Data

### 4.1 Two levels of data

| Level | What it holds | Coverage | Source |
|---|---|---|---|
| **Basic** | name, type, region, city, address, website | all of Russia | Rosobrnadzor open data (the register of educational organisations / accreditation); *check format and freshness on import* |
| **Detailed** | programmes, exams, places, fees, passing scores, dormitory, open days | Kaluga region, then if possible Moscow and the Tula region | official institution websites: the "Information about the educational organisation" section and the section for applicants (admission rules, past admission results) |

Every official website of an educational organisation has an "Information about the educational organisation" section with one structure set by Rosobrnadzor, so the detailed data are convenient to collect with one template.

### 4.2 How the detailed data are collected
1. The data are entered into a shared spreadsheet (Google Sheets or Excel), one sheet per entity: `institutions`, `programs`, `exams`, `scores`, `open_days`.
2. Each row must have `source_url` (where it came from) and `checked_at` (when it was checked).
3. The spreadsheet is exported to CSV and loaded by the import script (section 7), which checks the data and reports errors.
4. The data are refreshed for every admission campaign; at least once before the trial run.

### 4.3 Data model (PostgreSQL)

```sql
-- Regions and geography
CREATE TABLE regions (
    id              SERIAL PRIMARY KEY,
    code            TEXT UNIQUE NOT NULL,      -- ISO 3166-2, e.g. 'RU-KLU'
    name            TEXT NOT NULL,             -- 'Калужская область'
    federal_district TEXT NOT NULL
);

CREATE TABLE region_neighbors (
    region_id   INT REFERENCES regions(id),
    neighbor_id INT REFERENCES regions(id),
    level       SMALLINT NOT NULL DEFAULT 1,   -- 1 = shared border, 2 = large centre nearby
    PRIMARY KEY (region_id, neighbor_id)
);

CREATE TABLE cities (
    id        SERIAL PRIMARY KEY,
    region_id INT NOT NULL REFERENCES regions(id),
    name      TEXT NOT NULL,
    lat       DOUBLE PRECISION,
    lon       DOUBLE PRECISION
);

-- Institutions
CREATE TYPE institution_type AS ENUM ('university', 'branch', 'college', 'technikum');
CREATE TYPE detail_level     AS ENUM ('basic', 'full');

CREATE TABLE institutions (
    id            SERIAL PRIMARY KEY,
    name          TEXT NOT NULL,
    short_name    TEXT,
    type          institution_type NOT NULL,
    parent_id     INT REFERENCES institutions(id),  -- parent university of a branch
    city_id       INT NOT NULL REFERENCES cities(id),
    address       TEXT,
    website       TEXT,
    lat           DOUBLE PRECISION,
    lon           DOUBLE PRECISION,
    has_dormitory BOOLEAN,
    detail        detail_level NOT NULL DEFAULT 'basic',
    source_url    TEXT,
    checked_at    DATE
);

-- Fields of study / specialities
CREATE TYPE edu_level AS ENUM ('spo', 'bachelor', 'specialist');
CREATE TYPE edu_form  AS ENUM ('full_time', 'part_time', 'extramural');

CREATE TABLE fields (                        -- broad groups of programmes
    id   SERIAL PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,               -- '09.00.00'
    name TEXT NOT NULL                       -- 'Информатика и вычислительная техника'
);

CREATE TABLE programs (
    id               SERIAL PRIMARY KEY,
    institution_id   INT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    field_id         INT REFERENCES fields(id),
    code             TEXT NOT NULL,           -- '09.03.01' or '09.02.07'
    name             TEXT NOT NULL,
    level            edu_level NOT NULL,
    base_grade       SMALLINT NOT NULL CHECK (base_grade IN (9, 11)),
    form             edu_form NOT NULL,
    duration_months  SMALLINT,
    budget_places    INT,
    paid_places      INT,
    tuition_per_year INT,                     -- roubles
    admission_year   SMALLINT NOT NULL,
    source_url       TEXT,
    checked_at       DATE
);

-- Entrance exams ("either/or" groups)
CREATE TABLE subjects (
    id   SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL                 -- 'Математика (профиль)', 'Информатика', ...
);

CREATE TABLE program_exams (
    program_id  INT REFERENCES programs(id) ON DELETE CASCADE,
    exam_group  SMALLINT NOT NULL,            -- any subject within a group
    subject_id  INT REFERENCES subjects(id),
    min_score   SMALLINT,
    PRIMARY KEY (program_id, exam_group, subject_id)
);
-- Vocational (SPO) programmes usually have no entrance exams: a certificate competition -> no rows in program_exams.

CREATE TABLE passing_scores (
    program_id INT REFERENCES programs(id) ON DELETE CASCADE,
    year       SMALLINT NOT NULL,
    kind       TEXT NOT NULL CHECK (kind IN ('ege_sum', 'attestat_avg')),
    value      NUMERIC(6,2) NOT NULL,
    PRIMARY KEY (program_id, year, kind)
);

-- Professions and areas of interest
CREATE TABLE spheres (
    id   SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL                 -- 'IT', 'Медицина', 'Инженерия', ...
);

CREATE TABLE professions (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    description TEXT
);

CREATE TABLE program_professions (
    program_id    INT REFERENCES programs(id) ON DELETE CASCADE,
    profession_id INT REFERENCES professions(id),
    PRIMARY KEY (program_id, profession_id)
);

CREATE TABLE field_spheres (
    field_id  INT REFERENCES fields(id),
    sphere_id INT REFERENCES spheres(id),
    PRIMARY KEY (field_id, sphere_id)
);

-- Open days
CREATE TABLE open_days (
    id             SERIAL PRIMARY KEY,
    institution_id INT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    date           DATE NOT NULL,
    url            TEXT
);
```

Areas of interest are attached to groups of programmes (`field_spheres`), not to each programme, so they need not be set by hand on hundreds of rows.

---

## 5. Architecture and technologies

```
 Browser (phone / PC)
        │  HTTPS
        ▼
 ┌──────────────────┐      ┌───────────────────┐      ┌──────────────┐
 │ Frontend          │ ───▶ │ API (FastAPI)      │ ───▶ │ PostgreSQL    │
 │ React + TS + Vite │ JSON │ Python             │ SQL  │              │
 └──────────────────┘      └───────────────────┘      └──────────────┘
                                    ▲
                                    │ CSV import
                           scripts/import_*.py
```

| Part | Technology | Why |
|---|---|---|
| Frontend | React 18+, TypeScript, Vite | interface, responsive layout |
| Routing | React Router | catalogue, card and comparison pages |
| API requests | TanStack Query | caching, paged loading |
| Map | Leaflet + OpenStreetMap | free, no API keys |
| Backend | Python 3.12, FastAPI, Pydantic | REST API, data validation |
| Database access | SQLAlchemy 2 + Alembic | queries and schema migrations |
| Database | PostgreSQL 16 | data storage |
| Tests | pytest (API), Vitest (frontend) | checking the matching and filter logic |
| Running | Docker Compose | the same start locally and on the server |

---

## 6. API

All responses are JSON. Prefix `/api`.

| Method | Path | What it does |
|---|---|---|
| GET | `/regions` | list of regions |
| GET | `/regions/{code}/cities` | the region's cities |
| GET | `/institutions` | catalogue with filters and proximity sorting |
| GET | `/institutions/{id}` | full card with programmes |
| GET | `/programs` | programme search with filters |
| GET | `/compare?institutions=1,2,3` or `?programs=…` | data for the comparison table |
| POST | `/match` | matching programmes by subjects and interests |
| GET | `/map?region=RU-KLU&…` | map points (id, name, type, coordinates) |
| GET | `/subjects`, `/spheres`, `/fields` | reference lists for the filters |
| GET | `/meta` | when the data were last updated, record counts |

**`/institutions` parameters:**
`region` (the user's region code, required for sorting), `scope` (`own` | `near` | `all`), `type`, `city`, `field`, `subjects` (comma-separated), `base` (9 | 11), `form`, `budget` (1), `dorm` (1), `q` (search), `page`, `per_page`.

**A matching request:**

```http
POST /api/match
Content-Type: application/json

{
  "region": "RU-KLU",
  "scope": "near",
  "base_grade": 11,
  "subjects": [1, 2, 5],
  "spheres": [3]
}
```

**Response:**

```json
{
  "items": [
    {
      "program_id": 42,
      "code": "09.03.01",
      "name": "Информатика и вычислительная техника",
      "institution": { "id": 7, "name": "Калужский филиал МГТУ им. Н. Э. Баумана", "city": "Калуга" },
      "proximity": 0,
      "matched_spheres": 1,
      "budget_places": 50,
      "last_passing_score": { "year": 2026, "kind": "ege_sum", "value": 210 }
    }
  ],
  "total": 1
}
```

---

## 7. Data import

```
data/
  regions.csv            # regions (filled once)
  region_neighbors.csv   # region adjacency
  cities.csv
  subjects.csv, spheres.csv, fields.csv, field_spheres.csv
  institutions.csv       # detailed data (from the shared spreadsheet)
  programs.csv
  program_exams.csv
  passing_scores.csv
  open_days.csv
  registry/              # Rosobrnadzor open data export
```

- `scripts/import_registry.py` loads the basic list of institutions for all of Russia from the open data (`detail = 'basic'`).
- `scripts/import_csv.py` loads the detailed data from CSV. Each row is checked by a Pydantic model: required fields, programme codes in `NN.NN.NN` format, year, non-negative numbers, links. Records are upserted by key, so the import can be run again.
- The script prints a report: how many rows were added, updated and rejected, with the reasons for rejection.

---

## 8. Interface

### 8.1 Pages

| Path | Page |
|---|---|
| `/` | home: region choice, quick search, "Catalogue" and "Find a programme" buttons |
| `/catalog` | catalogue with filters |
| `/institution/:id` | institution card |
| `/compare` | comparison |
| `/match` | matching by subjects and interests (step by step: subjects → interests → result) |
| `/map` | map |
| `/tips`, `/tips/:slug` | "How not to make the wrong choice" |
| `/about` | about the project, data sources, update date |

### 8.2 Interface requirements
- **Phone first.** The layout targets widths from 360 px; on a computer it is wider. On a phone the filters open in a separate sheet.
- Buttons and controls at least 44×44 px.
- Plain language without bureaucratese; programme codes are shown but do not replace names.
- "Loading", "nothing found" (with advice to widen the search to neighbouring regions) and "error" states.
- Accessibility: text contrast at least 4.5:1, labelled fields, keyboard navigation.

---

## 9. Repository layout

```
Project/
├── README.md                 # this document
├── docker-compose.yml
├── backend/
│   ├── pyproject.toml
│   ├── alembic/              # database migrations
│   ├── app/
│   │   ├── main.py           # FastAPI entry point
│   │   ├── config.py         # settings (database connection string, etc.)
│   │   ├── db.py
│   │   ├── models.py         # SQLAlchemy tables
│   │   ├── schemas.py        # Pydantic models for API responses
│   │   ├── routers/          # regions, institutions, programs, compare, match, map, meta
│   │   └── services/
│   │       ├── proximity.py  # proximity levels and sorting
│   │       └── matching.py   # the matching rule
│   └── tests/
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── api/              # API request functions
│       ├── pages/
│       ├── components/
│       ├── hooks/            # useRegion, useCompare (localStorage)
│       └── content/tips/     # articles in Markdown
├── data/                     # CSV for import
└── scripts/                  # import_registry.py, import_csv.py
```

---

## 10. Deployment

- Locally: `docker compose up` starts PostgreSQL, the API and the frontend.
- On the internet: an inexpensive VPS (Russian hosting) with Docker. The frontend is built into static files (`npm run build`) and served by Nginx together with the API on one domain. The HTTPS certificate comes from Let's Encrypt.
- Database backup: a scheduled weekly `pg_dump`. The source CSV files are in the repository, so the database can be rebuilt from scratch.
- Secrets (the database password) are kept in a `.env` file that never enters the repository.

---

## 11. Personal data and analytics

- The service needs no registration and stores no data about users. The region, the comparison list and the filters are kept only in the user's browser.
- If a visit counter is added (e.g. Yandex Metrica), a cookie notice and a privacy policy page are needed.
- The "before" and "after" trial questionnaires are run through a separate online form, not through the site.

---

## 12. Testing and acceptance criteria

**Automated tests (pytest):**
- proximity levels: own region → 0, neighbour → 1, Moscow for the Kaluga region → 2, the rest → 3;
- catalogue sorting by proximity;
- the matching rule ("either/or" groups, vocational programmes without exams);
- catalogue filters and an empty result;
- CSV import: correct rows are loaded, wrong ones rejected with a clear reason.

**Manual checks before the trial run:**
- the site opens and works on 2–3 different phones (Android, iPhone) and a computer;
- for each institution with detailed data, 3 random programmes are checked against the official website;
- every detailed card has a source link and a check date.

**The service is ready for the trial run when:**
- the database holds detailed data on the universities, branches and colleges of the Kaluga region;
- the catalogue, filters, comparison, matching and map work;
- the site is published and opens from a link on a phone;
- no error keeps any page from opening.

---

## 13. Development stages (following the report's schedule)

| When | What | Result |
|---|---|---|
| November 2026 | questionnaires (in parallel); refining the requirements from the answers | the feature list is confirmed |
| December 2026 | the shared data spreadsheet, collecting data for the Kaluga region; region and adjacency tables | a filled spreadsheet |
| January 2027 | page mock-ups; database schema, migrations, import scripts; loading the basic register | a database with data, mock-ups |
| February 2027 | API: catalogue, filters, card, proximity sorting; frontend: catalogue and card | a working catalogue |
| March 2027 | comparison, matching, map, tips; tests; publication | the service is reachable by a link |
| March–April 2027 | a 2-week trial run, collecting feedback, fixes | "before/after" data, an improved service |
| April–May 2027 | screenshots and a description for the report, a presentation | materials for the defence |

---

## 14. Possible next steps

- Detailed data for the neighbouring regions and Moscow.
- Student reviews (moderated).
- Graduate employment and regional vacancies (from the open data of the "Work in Russia" portal).
- Reminders about open days and application deadlines.

---

## Appendix. A lighter stack

If there is not enough time or experience for a "server + database" setup, the same features can be built without a backend:

- the data are kept in JSON files that a script builds from the same shared spreadsheet;
- filtering, proximity sorting and matching run right in the browser; with a few hundred institutions with detailed data this is fast;
- the basic list for all of Russia is split into per-region files (`data/regions/RU-KLU.json`), and the browser loads only the ones it needs;
- the site is published for free as a static site (GitHub Pages and similar); no server or database is needed.

If this option is chosen, section 2.4 of the report ("Technical implementation") must be rewritten without FastAPI and PostgreSQL.
