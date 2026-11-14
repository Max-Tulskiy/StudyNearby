English · [Русский](data-sources.ru.md)

# Data sources

Every reference dataset used by the service, where it comes from and under which licence.
Facts about institutions have their own sources and are described by the ingestion changes.

## Geography (change `add-reference-geography`)

| Data | Source | Licence | Redistribution |
|---|---|---|---|
| Federal subjects of Russia: names, ISO 3166-2 codes, shared borders | [Wikidata](https://www.wikidata.org) SPARQL (`wd:Q43263`, properties P300, P1566, P47) | CC0 1.0 | Allowed without conditions |
| Cities: Russian names, coordinates, population | [GeoNames](https://www.geonames.org) dump files | CC BY 4.0 | Allowed **with attribution**: the "Ещё" page and `/privacy` must name GeoNames |

The data is committed as CSV files in `backend/data/geography/`. The application never calls
these services: `backend/tools/build_geography.py` downloads them on demand and rewrites the
files, and a person reviews the resulting diff.

```bash
cd backend && uv run python -m tools.build_geography      # rebuild the CSV files
DATABASE_URL=... uv run python -m app.geography.loader    # load them into the database
```

### How the files are made

- `regions.csv`: the 89 federal subjects listed in Wikidata. The code is the ISO 3166-2 code;
  five regions that have none get a project code in the same style (`RU-CR`, `RU-DON`,
  `RU-LUG`, `RU-KHE`, `RU-ZAP`).
- `adjacency_wikidata.csv`: borders that Wikidata names **from both sides**. A border named
  from one side only is not trusted automatically (the source has errors, for example it lists
  Voronezh and Samara as neighbours); each such case is decided by hand in
  `adjacency_overrides.csv` together with a reason, and the build prints the list to review.
- `hubs.csv`: nearby centres that do not border a region (proximity tier 2), edited by hand.
  The first entry, Kaluga region to Moscow, is also a border in the data, so tier 1 applies;
  the entry stays because the requirement names it.
- `cities.csv`: populated places with at least 5 000 inhabitants plus all administrative
  centres down to district level, which have a Russian name written in Cyrillic in GeoNames
  (transliterations and stress marks are dropped). About 3 300 cities. A few small district
  centres with no Cyrillic name in GeoNames are therefore missing.
- For Sevastopol and the Donetsk, Luhansk, Zaporozhye and Kherson regions the cities are a
  hand-picked list in the build tool, which includes the regional capitals. A list entry can give
  the name to show and the GeoNames spelling or id to look up. Edit the list to change coverage.

### Known limits

- Cities of the Donetsk, Luhansk, Zaporozhye and Kherson regions are a short hand-picked list
  (9 to 19 per region), not everything above a population limit; institutions in other towns need an addition to the list.
- Sevastopol has the project code `RU-SEV`. A test checks that every region code starts with `RU-`.
- City coordinates are the settlement centre, not the campus address.
- Regions are the 89 subjects as used in Russian official registers.

## Register of accredited organisations (change `add-registry-import`)

Official open data of Rosobrnadzor, dataset "Реестр организаций, осуществляющих образовательную
деятельность по имеющим государственную аккредитацию образовательным программам"
(page `obrnadzor.gov.ru/otkrytoe-pravitelstvo/opendata/7701537808-raoo/`, data at
`isga.obrnadzor.gov.ru/accredreestr/opendata/`). Studied on the file downloaded on 2026-10-30.

| | |
|---|---|
| File | `data-20261029-structure-20160713.xml` (date of the data 2026-10-29, structure version 2016-07-13) |
| Format | One XML document, UTF-8, 1.02 GB. A detached signature `.sig` (1.39 GB) comes with it and is not used |
| Size | 107 464 certificates, 146 305 supplements, 900 022 programmes |
| Parsing | Streams in about 16 s with constant memory (`iterparse`, clear each certificate) |
| Licence | The page refers to the standard terms for open data (data.gov.ru); the site requires a link to Rosobrnadzor when its materials are reused, so credits name Rosobrnadzor |
| Not confirmed | The direct download URL (the sites did not open from the developer's network without a Russian address), the update frequency (the date in the file name suggests daily files) |

The licences register (`.../7701537808-fbdrl/`) was **not** obtained. The accreditation register
alone already contains addresses, websites and programme codes, so the importer does not need it.
Institutions that hold a licence but no accreditation yet (for example newly opened colleges)
are therefore missing until that register is added.

### Structure

```
OpenData / Certificates / Certificate              one accreditation certificate
  ├ Id, StatusName, RegionName, RegionCode, RegNumber, IssueDate, EndDate, ...
  ├ ActualEducationOrganization                     the organisation as it exists now
  │    Id, FullName, ShortName, PostAddress, WebSite, INN, OGRN, KPP, IsBranch, HeadEduOrgId, ...
  └ Supplements / Supplement                        an appendix of the certificate
       Id, StatusName, IsForBranch, EduOrgFullName, EduOrgShortName, EduOrgAddress, EduOrgKPP, ...
       └ EducationalPrograms / EducationalProgram
            Id, EduLevelName, ProgrammName, ProgrammCode, UGSName, UGSCode,
            EduNormativePeriod, Qualification, IsAccredited, IsCanceled, IsSuspended
```

Columns the importer reads (everything else is ignored, in particular the head's name, phone,
fax and e-mail, which are personal or unnecessary data and are never stored):

- Certificate: `Id`, `StatusName`, `RegionName`.
- ActualEducationOrganization: `Id`, `FullName`, `ShortName`, `PostAddress`, `WebSite`, `INN`, `OGRN`, `KPP`.
- Supplement: `Id`, `StatusName`, `IsForBranch`, `EduOrgFullName`, `EduOrgShortName`, `EduOrgAddress`, `EduOrgKPP`.
- Program: `Id`, `EduLevelName`, `ProgrammName`, `ProgrammCode`, `UGSName`, `UGSCode`, `EduNormativePeriod`, `Qualification`, `IsCanceled`, `IsSuspended`.

### What the data looks like (findings)

- **Mostly not for us.** Only 43 405 certificates are "Действующее" (63 284 are "Недействующее").
  The register covers schools, kindergartens and others too; programme levels include "Начальное
  общее образование" and so on. Out of 42 653 organisations with an active certificate, 3 619 have an
  active supplement with a college or university programme that has a modern code (`NN.NN.NN`):
  776 higher education only, 2 373 secondary vocational only, 470 both.
- **Colleges are often accredited by group.** Many colleges have no programme code at all: the
  supplement lists the group of specialities (`UGSCode` "09.00.00", `UGSName`, empty
  `ProgrammCode`), because a college is accredited for an enlarged group rather than for each
  speciality. In the snapshot of 2026-10-29 that left 1 128 organisations with an active
  certificate out of the base list (989 colleges and technikums, 81 of them in Moscow). The
  groups are stored in `accredited_groups`; a speciality of a group that an aggregator lists
  becomes a programme of the college (unpublished, with the aggregator as its source), and the
  register never deactivates a programme of another source.
- **The level alone is not enough.** Schools appear with the level "Среднее профессиональное
  образование" and a general-education programme name. A programme counts only if its code has the
  form `NN.NN.NN` and its level is secondary vocational or higher education.
- **No institution type in the data.** `TypeName`, `KindName` and `FormName` are empty everywhere.
  The type is derived from the name ("колледж", "техникум", "университет", "институт", "академия"...)
  and from the programme levels.
- **Branches are supplements.** `ActualEducationOrganization.IsBranch` is set on 1.9 % of
  organisations and `HeadEduOrgId` on 0.3 %, but a university's branches are listed inside the
  head organisation's certificate as supplements with `IsForBranch=1` and their own name, address
  and KPP (22 205 such supplements; 1 267 distinct branches with modern programmes, for example
  the Kaluga branches of МГТУ им. Баумана and the Obninsk institute of atomic energy).
- **`IsAccredited` is unreliable.** It is empty on every secondary vocational programme in
  Kaluga region although their supplements are active, so the supplement status decides.
- **Regions** are named in many ways ("г. Москва", "Республика Татарстан (Татарстан)",
  "Чувашская Республика - Чувашия"), 91 distinct values including an empty one and "образовательные
  учреждения, находящиеся за пределами Российской Федерации". All 89 regions of the reference
  geography occur.
- **Addresses are free text** ("г. Калуга", "город Выкса, село Нижняя Верея", "с. Детчино",
  upper case, with or without the postcode and country). Villages that are not in the city list
  will stay unmatched.
- Website filled for 89 % of organisations; many lack a scheme (`college-balabanovo.ru`).

### Spot check against official sites (task 4.1, 30 October 2026)

Ten organisations were compared with their sites (4 universities, 3 colleges, 3 technikums): names,
cities and types matched. Programme counts differed (the database had 330 programmes, the sites
listed about 475). The register file was then counted directly for the same ten, and **the database
equals what the register holds** for nine of them (for example Cherepovets State University: 129
entries, 109 distinct code and level pairs, 109 in the database). The tenth, Ivanovo Polytechnic,
has 87 in the register and 86 in the database and is still to be explained. So the import is faithful
to the register, and the gap to the sites has three causes:

- **Sites count more rows** than the database keeps: profiles, study forms and continuing
  education are separate rows on a site, while the database keeps one programme per code and level.
- **Programmes not yet accredited are absent.** A programme is accredited only after its first
  graduation, so new programmes appear in the register late. This is the main gap for colleges; for
  example the Chelyabinsk technikum has 1 modern-code programme in the register and 19 on its site.
  The licences register would cover them, which is why it must be added (see `design.md`).
- **Legacy codes are skipped on purpose** (six digits, such as `190631`): they belong to the old
  classifier and cannot be applied to now. Skipped in the register: Chelyabinsk 6, Uglich 14,
  Volkhov 10, Kaliningrad 3, Tomsk 1, Volgograd 1.
