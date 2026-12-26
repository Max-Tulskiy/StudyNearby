[English](catalog-api.md) · Русский

# API каталога

Экраны читают базу через эти эндпоинты (изменение `add-institution-catalog`). Баллы школьника
никогда не покидают браузер: сервер отбирает программы по месту и фильтрам, а шанс считает
браузер (`frontend/src/lib/chance.ts`).

Возвращаются только опубликованные строки (`app/provenance.published_only`). Все ответы — JSON в
camelCase; идентификаторы — строки. Ошибки имеют прежний вид `{"code": ..., "message": "<по-русски>"}`.

## Структуры

```ts
type InstitutionType = 'university' | 'branch' | 'college' | 'technikum' | 'unclassified'
type ProgramLevel = 'bachelor' | 'specialist' | 'spo'          // магистратура и аспирантура не отдаются
type StudyForm = 'full' | 'part' | 'extramural'                // full_time, mixed, part_time
type SubjectId = 'rus' | 'math' | 'phys' | 'inf' | 'chem' | 'bio' | 'hist' | 'soc' | 'eng' | 'lit'
  | 'geo' | 'creative' | 'professional' | 'physical'
type Source = { url: string; retrievedAt: string /* дата ISO */; status: 'auto' | 'reviewed'; name: string }

type City = { id: string; name: string; regionCode: string; regionName: string; lat: number; lon: number }

type Institution = {
  id: string; name: string; shortName: string; type: InstitutionType
  parentId?: string; parentName?: string                       // филиалы
  parentWebsite?: string                                       // сайт головного вуза для филиала без своего
  cityId?: string; address: string
  point?: { lat: number; lon: number }                         // здание (геокодирование Harvester)
  website: string
  dorm: boolean | null                                         // null: не собрано
  accredited: boolean
  detail: 'basic' | 'full'                                     // full: есть цифры приёма
  knownDirections: string[]                                    // названия направлений его программ
  source: Source
  openDays: { date: string; url?: string }[]                   // пусто, пока не собрано
}

type YearStat = {
  year: number
  passing: number | null       // проходной балл на бюджет
  average: number | null       // средний балл зачисленных
  places: number | null        // бюджетные места
  paidPlaces: number | null
  totalPlaces: number | null  // все места, если бюджетные и платные не опубликованы отдельно
  tuition: number | null       // рублей в год
}

type ExamGroup = { subjects: SubjectId[]; min?: Partial<Record<SubjectId, number>> }  // ЛЮБОЙ ОДИН предмет

type Program = {
  id: string                   // "<programs.id>-<form>-<base>", по одной на форму обучения и базу поступления
  institutionId: string
  code: string; name: string; level: ProgramLevel
  baseGrade: 9 | 11            // entry_base grade9 -> 9, grade11 и any -> 11
  form: StudyForm
  years: number | null         // из programs.duration ("4 года", "3 года 10 месяцев" -> 3.8, "4" -> 4)
  field: string                // fields_of_study.name кода направления
  spheres: Sphere[]            // по первым двум цифрам кода, см. app/catalog/spheres.py
  scoreKind: 'exam_sum' | 'certificate_average'
  groups: ExamGroup[]          // пусто: приём по среднему баллу аттестата
  history: YearStat[]          // по возрастанию года
  tuition: number | null       // последняя известная
  jobs: string[]               // пусто, пока не собрано
  source: Source               // последней годовой записи, иначе программы
}

type InstitutionSummary = {
  institution: Institution; city?: City
  tier: 0 | 1 | 2 | 3; distanceKm: number | null
  programCount: number; budgetPlaces: number   // последний год, сумма по программам
}
```

Предметы сопоставляются по `subjects.name`: Русский язык→rus, Математика→math, Физика→phys,
Информатика→inf, Химия→chem, Биология→bio, История→hist, Обществознание→soc, Литература→lit,
География→geo, любой иностранный язык→eng (объединяются внутри группы), Творческое испытание→creative,
Профессиональное испытание→professional, Испытание по физической подготовке→physical.

Вариант программы есть для каждой пары (форма обучения, база поступления), у которой есть годовые
записи; у программы без записей один вариант: очная форма, база 9 для `spo`, иначе 11, пустая
история.

Уровень относительно региона пользователя (по `cityId`, иначе по `region`): 0 — тот же регион,
1 — граничащий (`region_borders`), 2 — крупный центр (`region_hubs`), 3 — остальные; без места
всё получает уровень 3 и расстояния нет. Расстояние считается от города пользователя до точки
учебного заведения, иначе до его города.

## Эндпоинты

| Метод и путь | Ответ |
|---|---|
| `GET /api/regions` (есть) | регионы с соседями и центрами |
| `GET /api/cities?q=` (есть) | поиск города |
| `GET /api/cities/{id}` | `City`; 404 `city_not_found` |
| `GET /api/cities/nearest?lat=&lon=` | ближайший `City` (координаты не сохраняются и не пишутся в лог) |
| `GET /api/cities/{id}/stats` | `{inCity, inRegion, inNear}`: действующие учебные заведения в городе, его регионе, граничащих регионах и центрах |
| `GET /api/institutions` | `{total, items: InstitutionSummary[]}` |
| `GET /api/institutions/{id}` | `{institution, city, programs: Program[]}`; 404 `institution_not_found` |
| `GET /api/programs/{id}` | `{program, institution, city}`; 404 `program_not_found` |
| `GET /api/programs` | `{total, items: {program, institution, city, tier, distanceKm}[]}` |

Параметры `GET /api/institutions`: `cityId`, `region`, `scope=own|near|all` (own — уровень 0,
near — уровень ≤ 2; без места игнорируется), `q` (слова в названии, кратком названии, городе или
названиях программ; с допуском опечаток через pg_trgm; не длиннее 100 символов, длиннее — 422;
используются только первые 5 разных слов; `%` и `_` совпадают буквально), `type` (можно
повторять), `base=9|11`, `budget=true` (бюджетные места в последнем году), `sphere` и `subject`
(можно повторять, любое из), `inRegion` (код региона), `limit` (по умолчанию 50, максимум 200),
`offset` (по умолчанию 0, максимум 10 000). Порядок: уровень, расстояние, сначала
`detail = full`, название.

`GET /api/programs` (кандидаты для рекомендации; шанс и итоговый порядок считает браузер):
`cityId`, `region`, `scope=city|own|near|all`, `level=university|college|any` (university —
бакалавриат и специалитет; college — spo), `base=9|11`, `budget=true`, `form`, `subject` (можно
повторять: предметы школьника; программа подходит, если в каждой группе экзаменов есть один из них;
группы творческих, профессиональных и физических испытаний её не исключают), `inRegion`,
`limit` (по умолчанию 300, максимум 1000). Порядок: уровень, расстояние, сначала программы с
историей.
