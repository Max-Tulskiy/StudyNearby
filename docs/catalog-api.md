English · [Русский](catalog-api.ru.md)

# Catalog API

The screens read the database through these endpoints (change `add-institution-catalog`). The
student's scores never leave the browser: the server selects programmes by place and filters, and
the browser computes the chance (`frontend/src/lib/chance.ts`).

Only published rows are returned (`app/provenance.published_only`). All responses are JSON in
camelCase; ids are strings. Errors use the existing shape `{"code": ..., "message": "<Russian>"}`.

## Shapes

```ts
type InstitutionType = 'university' | 'branch' | 'college' | 'technikum' | 'unclassified'
type ProgramLevel = 'bachelor' | 'specialist' | 'spo'          // master and postgraduate are not served
type StudyForm = 'full' | 'part' | 'extramural'                // full_time, mixed, part_time
type SubjectId = 'rus' | 'math' | 'phys' | 'inf' | 'chem' | 'bio' | 'hist' | 'soc' | 'eng' | 'lit'
  | 'geo' | 'creative' | 'professional' | 'physical'
type Source = { url: string; retrievedAt: string /* ISO date */; status: 'auto' | 'reviewed'; name: string }

type City = { id: string; name: string; regionCode: string; regionName: string; lat: number; lon: number }

type Institution = {
  id: string; name: string; shortName: string; type: InstitutionType
  parentId?: string; parentName?: string                       // branches
  parentWebsite?: string                                       // the head's site, for a branch without one
  cityId?: string; address: string
  point?: { lat: number; lon: number }                         // the building (Harvester geocoding)
  website: string
  dorm: boolean | null                                         // null: not collected
  accredited: boolean
  detail: 'basic' | 'full'                                     // full: has admission figures
  knownDirections: string[]                                    // field names of its programmes
  source: Source
  openDays: { date: string; url?: string }[]                   // empty until collected
}

type YearStat = {
  year: number
  passing: number | null       // passing score on budget places
  average: number | null       // average score of the admitted
  places: number | null        // budget places
  paidPlaces: number | null
  totalPlaces: number | null  // all places, when budget and paid are not published separately
  tuition: number | null       // roubles a year
}

type ExamGroup = { subjects: SubjectId[]; min?: Partial<Record<SubjectId, number>> }  // any ONE subject

type Program = {
  id: string                   // "<programs.id>-<form>-<base>", one per study form and entry base
  institutionId: string
  code: string; name: string; level: ProgramLevel
  baseGrade: 9 | 11            // entry_base grade9 -> 9, grade11 and any -> 11
  form: StudyForm
  years: number | null         // from programs.duration ("4 года", "3 года 10 месяцев" -> 3.8, "4" -> 4)
  field: string                // fields_of_study.name of the field code
  spheres: Sphere[]            // from the first two digits of the code, see app/catalog/spheres.py
  scoreKind: 'exam_sum' | 'certificate_average'
  groups: ExamGroup[]          // empty: admission by certificate average
  history: YearStat[]          // ascending by year
  tuition: number | null       // latest known
  jobs: string[]               // empty until collected
  source: Source               // of the latest yearly record, else of the programme
}

type InstitutionSummary = {
  institution: Institution; city?: City
  tier: 0 | 1 | 2 | 3; distanceKm: number | null
  programCount: number; budgetPlaces: number   // latest year, summed over programmes
}
```

Subjects map from `subjects.name`: Русский язык→rus, Математика→math, Физика→phys,
Информатика→inf, Химия→chem, Биология→bio, История→hist, Обществознание→soc, Литература→lit,
География→geo, every foreign language→eng (merged within a group), Творческое испытание→creative,
Профессиональное испытание→professional, Испытание по физической подготовке→physical.

A programme variant exists for every (study form, entry base) that has yearly records; a
programme with none has one variant: full time, base 9 for `spo`, 11 otherwise, empty history.

Tier relative to the user's region (from `cityId`, else `region`): 0 same region, 1 bordering
(`region_borders`), 2 hub (`region_hubs`), 3 other; without a place everything is tier 3 and
there is no distance. Distance is from the user's city to the institution's point, else to its
city.

## Endpoints

| Method and path | Answer |
|---|---|
| `GET /api/regions` (exists) | regions with neighbours and hubs |
| `GET /api/cities?q=` (exists) | city search |
| `GET /api/cities/{id}` | `City`; 404 `city_not_found` |
| `GET /api/cities/nearest?lat=&lon=` | the nearest `City` (coordinates are not stored or logged) |
| `GET /api/cities/{id}/stats` | `{inCity, inRegion, inNear}`: active institutions in the city, its region, bordering and hub regions |
| `GET /api/institutions` | `{total, items: InstitutionSummary[]}` |
| `GET /api/institutions/{id}` | `{institution, city, programs: Program[]}`; 404 `institution_not_found` |
| `GET /api/programs/{id}` | `{program, institution, city}`; 404 `program_not_found` |
| `GET /api/programs` | `{total, items: {program, institution, city, tier, distanceKm}[]}` |

`GET /api/institutions` parameters: `cityId`, `region`, `scope=own|near|all` (own: tier 0, near:
tier ≤ 2; ignored without a place), `q` (words in the name, short name, city or programme names;
typo-tolerant with pg_trgm; at most 100 characters, longer is 422; only the first 5 distinct words
are used; `%` and `_` match literally), `type` (repeatable), `base=9|11`, `budget=true` (budget places in
the latest year), `sphere` and `subject` (repeatable, any of), `inRegion` (a region code),
`limit` (default 50, max 200), `offset` (default 0, max 10,000). Order: tier, distance,
`detail = full` first, name.

`GET /api/programs` (candidates for the recommendation; the browser computes the chance and the
final order): `cityId`, `region`, `scope=city|own|near|all`, `level=university|college|any`
(university: bachelor and specialist; college: spo), `base=9|11`, `budget=true`, `form`,
`subject` (repeatable: the student's subjects; a programme qualifies when every exam group has
one of them, groups of creative/professional/physical tests do not exclude it), `inRegion`,
`limit` (default 300, max 1000). Order: tier, distance, programmes with history first.
