/**
 * DEMO DATA. Institutions and programmes are real names, but every number
 * (scores, places, prices) is invented so the interface can be built and
 * tested before the data pipeline exists. The API replaces this module.
 */
import type {
  City, ExamGroup, Institution, Program, ProgramLevel, Region, Source, Sphere, YearStat,
} from '../../data/types.js'

export const regions: Region[] = [
  { code: 'RU-KLU', name: 'Калужская область', neighbors: ['RU-MOS', 'RU-TUL', 'RU-ORL', 'RU-BRY', 'RU-SMO'], hubs: ['RU-MOW'] },
  { code: 'RU-MOS', name: 'Московская область', neighbors: ['RU-KLU', 'RU-TUL', 'RU-SMO', 'RU-MOW'], hubs: [] },
  { code: 'RU-TUL', name: 'Тульская область', neighbors: ['RU-KLU', 'RU-MOS', 'RU-ORL'], hubs: ['RU-MOW'] },
  { code: 'RU-MOW', name: 'Москва', neighbors: ['RU-MOS'], hubs: [] },
  { code: 'RU-ORL', name: 'Орловская область', neighbors: ['RU-KLU', 'RU-TUL', 'RU-BRY'], hubs: [] },
  { code: 'RU-BRY', name: 'Брянская область', neighbors: ['RU-KLU', 'RU-ORL', 'RU-SMO'], hubs: [] },
  { code: 'RU-SMO', name: 'Смоленская область', neighbors: ['RU-KLU', 'RU-MOS', 'RU-BRY'], hubs: [] },
  { code: 'RU-TA', name: 'Республика Татарстан', neighbors: [], hubs: [] },
  { code: 'RU-KGD', name: 'Калининградская область', neighbors: [], hubs: [] },
  { code: 'RU-VGG', name: 'Волгоградская область', neighbors: [], hubs: [] },
]

const c = (id: string, name: string, regionCode: string, lat: number, lon: number): City => ({ id, name, regionCode, regionName: regions.find((r) => r.code === regionCode)?.name ?? '', lat, lon })

export const cities: City[] = [
  c('1', 'Калуга', 'RU-KLU', 54.5293, 36.2754),
  c('2', 'Обнинск', 'RU-KLU', 55.0968, 36.6101),
  c('3', 'Людиново', 'RU-KLU', 53.8683, 34.438),
  c('4', 'Малоярославец', 'RU-KLU', 55.0119, 36.4586),
  c('5', 'Боровск', 'RU-KLU', 55.2111, 36.4936),
  c('6', 'Тула', 'RU-TUL', 54.193, 37.6177),
  c('7', 'Москва', 'RU-MOW', 55.7558, 37.6173),
  c('8', 'Королёв', 'RU-MOS', 55.9142, 37.8545),
  c('9', 'Кашира', 'RU-MOS', 54.8444, 38.1569),
  c('10', 'Орёл', 'RU-ORL', 52.9651, 36.0785),
  c('11', 'Брянск', 'RU-BRY', 53.2434, 34.364),
  c('12', 'Смоленск', 'RU-SMO', 54.7826, 32.0453),
  c('13', 'Казань', 'RU-TA', 55.7887, 49.1221),
  c('14', 'Калининград', 'RU-KGD', 54.7104, 20.4522),
  c('15', 'Камышин', 'RU-VGG', 50.0983, 45.4172),
]

/** Cities suggested as quick picks next to the picker. */
export const popularCityIds = ['1', '2', '3', '4']

const src = (url: string, status: Source['status'] = 'auto', retrievedAt = '2026-10-12'): Source => ({ url, status, retrievedAt, name: 'Источник' })

export const institutions: Institution[] = [
  {
    id: 'kgu', name: 'Калужский государственный университет им. К. Э. Циолковского', shortName: 'КГУ им. Циолковского',
    type: 'university', cityId: '1', address: 'Калуга, ул. Степана Разина, 26', point: { lat: 54.50905, lon: 36.27377 }, website: 'https://tksu.ru/',
    dorm: true, accredited: true, detail: 'full', source: src('https://tksu.ru/', 'reviewed'),
    knownDirections: [], openDays: [{ date: '2026-11-14' }, { date: '2027-02-20' }],
  },
  {
    id: 'bmstu-kaluga', name: 'Калужский филиал МГТУ им. Н. Э. Баумана', shortName: 'МГТУ, Калужский филиал',
    type: 'branch', parentName: 'МГТУ, Москва', cityId: '1', address: 'Калуга, ул. Баженова, 2', point: { lat: 54.5082, lon: 36.24817 }, website: 'https://bmstu-kaluga.ru/',
    dorm: true, accredited: true, detail: 'full', source: src('https://bmstu-kaluga.ru/', 'reviewed'),
    knownDirections: [], openDays: [{ date: '2026-11-21' }, { date: '2027-03-06' }],
  },
  {
    id: 'mephi-obninsk', name: 'Обнинский институт атомной энергетики — филиал НИЯУ МИФИ', shortName: 'ИАТЭ НИЯУ МИФИ',
    type: 'branch', parentName: 'НИЯУ МИФИ, Москва', parentWebsite: 'https://mephi.ru/', cityId: '2', address: 'Обнинск, Студгородок, 1', point: { lat: 55.13763, lon: 36.61308 }, website: '',
    dorm: true, accredited: true, detail: 'full', source: src('https://iate.obninsk.ru/'),
    knownDirections: [], openDays: [{ date: '2026-12-05' }],
  },
  {
    id: 'kaluga-it-college', name: 'Калужский колледж информационных технологий и управления', shortName: 'Колледж ИТ и управления',
    type: 'college', cityId: '1', address: 'Калуга, ул. Московская, 12', website: 'https://example.org/kaluga-it',
    dorm: true, accredited: true, detail: 'full', source: src('https://example.org/kaluga-it'),
    knownDirections: [], openDays: [{ date: '2027-03-13' }],
  },
  {
    id: 'kaluga-ped-college', name: 'Калужский педагогический колледж', shortName: 'Педагогический колледж',
    type: 'college', cityId: '1', address: 'Калуга, ул. Гагарина, 5', point: { lat: 54.51392, lon: 36.23922 }, website: 'https://example.org/kaluga-ped',
    dorm: false, accredited: true, detail: 'full', source: src('https://example.org/kaluga-ped'),
    knownDirections: [], openDays: [],
  },
  {
    id: 'obninsk-college', name: 'Обнинский колледж технологий и услуг', shortName: 'Обнинский колледж',
    type: 'college', cityId: '2', address: 'Обнинск, пр. Ленина, 100', point: { lat: 55.10552, lon: 36.59949 }, website: '', // the register often has no site
    dorm: false, accredited: true, detail: 'basic', knownDirections: ['Сервис и туризм', 'Поварское дело', 'Сварочное производство'],
    source: src('https://example.org/obninsk-college'), openDays: [],
  },
  {
    id: 'tgu', name: 'Тульский государственный университет', shortName: 'ТулГУ', type: 'university', cityId: '6',
    address: 'Тула, пр. Ленина, 92', point: { lat: 54.1668, lon: 37.58645 }, website: 'https://tsu.tula.ru/', dorm: true, accredited: true, detail: 'full',
    source: src('https://tsu.tula.ru/'), knownDirections: [], openDays: [{ date: '2026-11-28' }],
  },
  {
    id: 'bmstu', name: 'МГТУ им. Н. Э. Баумана', shortName: 'МГТУ им. Баумана', type: 'university', cityId: '7',
    address: 'Москва, 2-я Бауманская ул., 5', point: { lat: 55.76594, lon: 37.68463 }, website: 'https://bmstu.ru/', dorm: true, accredited: true, detail: 'full',
    source: src('https://bmstu.ru/', 'reviewed'), knownDirections: [], openDays: [{ date: '2026-12-12' }],
  },
  {
    id: 'hse', name: 'НИУ «Высшая школа экономики»', shortName: 'НИУ ВШЭ', type: 'university', cityId: '7',
    address: 'Москва, ул. Мясницкая, 20', point: { lat: 55.76149, lon: 37.63334 }, website: 'https://www.hse.ru/', dorm: true, accredited: true, detail: 'full',
    source: src('https://www.hse.ru/'), knownDirections: [], openDays: [{ date: '2026-11-22' }],
  },
  {
    id: 'mephi', name: 'Национальный исследовательский ядерный университет «МИФИ»', shortName: 'НИЯУ МИФИ', type: 'university',
    cityId: '7', address: 'Москва, Каширское ш., 31', point: { lat: 55.65048, lon: 37.66583 }, website: 'https://mephi.ru/', dorm: true, accredited: true,
    detail: 'full', source: src('https://mephi.ru/'), knownDirections: [], openDays: [{ date: '2026-11-15' }],
  },
  {
    id: 'oryol-univ', name: 'Орловский государственный университет им. И. С. Тургенева', shortName: 'ОГУ им. Тургенева', type: 'university',
    cityId: '10', address: 'Орёл, ул. Комсомольская, 95', point: { lat: 52.95127, lon: 36.06376 }, website: 'https://oreluniver.ru/', dorm: true, accredited: true,
    detail: 'full', source: src('https://oreluniver.ru/'), knownDirections: [], openDays: [],
  },
  {
    id: 'bgtu', name: 'Брянский государственный технический университет', shortName: 'БГТУ', type: 'university', cityId: '11',
    address: 'Брянск, бул. 50 лет Октября, 7', point: { lat: 53.30371, lon: 34.30346 }, website: 'https://tu-bryansk.ru/', dorm: true, accredited: true, detail: 'full',
    source: src('https://tu-bryansk.ru/'), knownDirections: [], openDays: [],
  },
  {
    id: 'smolensk-univ', name: 'Смоленский государственный университет', shortName: 'СмолГУ', type: 'university', cityId: '12',
    address: 'Смоленск, ул. Пржевальского, 4', point: { lat: 54.7848, lon: 32.04553 }, website: 'https://smolgu.ru/', dorm: true, accredited: true, detail: 'basic',
    knownDirections: ['Педагогическое образование', 'Физическая культура', 'Информационные системы'],
    source: src('https://smolgu.ru/'), openDays: [],
  },
  {
    id: 'kfu', name: 'Казанский (Приволжский) федеральный университет', shortName: 'КФУ', type: 'university', cityId: '13',
    address: 'Казань, ул. Кремлёвская, 18', point: { lat: 55.79096, lon: 49.11906 }, website: 'https://kpfu.ru/', dorm: true, accredited: true, detail: 'full',
    source: src('https://kpfu.ru/'), knownDirections: [], openDays: [],
  },
  {
    id: 'bfu', name: 'Балтийский федеральный университет им. И. Канта', shortName: 'БФУ им. Канта', type: 'university',
    cityId: '14', address: 'Калининград, ул. А. Невского, 14', point: { lat: 54.72416, lon: 20.52753 }, website: 'https://kantiana.ru/', dorm: true,
    accredited: true, detail: 'basic', knownDirections: ['Информатика', 'Лингвистика', 'Международные отношения'],
    source: src('https://kantiana.ru/'), openDays: [],
  },
]

const history = (startYear: number, passing: number[], places: number[]): YearStat[] =>
  passing.map((p, i) => ({ year: startYear + i, passing: p, average: null, places: places[i] ?? places[places.length - 1], paidPlaces: null, tuition: null }))

const grp = (subjects: ExamGroup['subjects'], min?: ExamGroup['min']): ExamGroup => ({ subjects, min })
const RUS = grp(['rus'], { rus: 40 })
const MATH = grp(['math'], { math: 39 })
const PHYS_INF = grp(['phys', 'inf'], { phys: 41, inf: 46 })

type Seed = {
  id: string; inst: string; code: string; name: string; level?: ProgramLevel; base?: 9 | 11; years: number
  field: string; spheres: Sphere[]; groups: ExamGroup[]; passing: number[]; places: number[]; from?: number
  tuition?: number; jobs: string[]
}

const seeds: Seed[] = [
  { id: 'bmstu-k-ivt', inst: 'bmstu-kaluga', code: '09.03.01', name: 'Информатика и вычислительная техника', years: 4, field: 'Информатика', spheres: ['it', 'eng'],
    groups: [RUS, MATH, PHYS_INF], passing: [221, 228, 232, 236, 239], places: [40, 42, 45, 45, 45], tuition: 245000,
    jobs: ['Программист', 'Системный инженер', 'Инженер-электроник', 'Специалист по кибербезопасности'] },
  { id: 'bmstu-k-kto', inst: 'bmstu-kaluga', code: '15.03.05', name: 'Конструкторско-технологическое обеспечение машиностроительных производств', years: 4, field: 'Машиностроение', spheres: ['eng'],
    groups: [RUS, MATH, grp(['phys', 'inf'], { phys: 41, inf: 46 })], passing: [186, 190, 195, 198, 201], places: [30, 30, 30, 30, 30], tuition: 225000,
    jobs: ['Инженер-конструктор', 'Технолог', 'Менеджер производства'] },
  { id: 'bmstu-k-mech', inst: 'bmstu-kaluga', code: '15.03.06', name: 'Мехатроника и робототехника', years: 4, field: 'Машиностроение', spheres: ['eng', 'it'],
    groups: [RUS, MATH, grp(['phys'], { phys: 55 })], passing: [205, 209, 214, 218, 222], places: [20, 20, 20, 20, 20], tuition: 235000,
    jobs: ['Инженер-робототехник', 'Конструктор', 'Наладчик автоматизированных линий'] },
  { id: 'kgu-pi', inst: 'kgu', code: '09.03.03', name: 'Прикладная информатика', years: 4, field: 'Информатика', spheres: ['it', 'eco'],
    groups: [RUS, MATH, PHYS_INF], passing: [200, 204, 209, 212, 215], places: [25, 25, 25, 25, 25], tuition: 165000,
    jobs: ['Аналитик данных', 'Разработчик', 'Специалист по внедрению ИС'] },
  { id: 'kgu-ped', inst: 'kgu', code: '44.03.01', name: 'Педагогическое образование', years: 4, field: 'Педагогика', spheres: ['edu'],
    groups: [grp(['rus'], { rus: 40 }), grp(['soc', 'bio', 'hist'], { soc: 45, bio: 36, hist: 35 })], passing: [128, 131, 135, 134, 138], places: [60, 60, 70, 70, 70], tuition: 120000,
    jobs: ['Учитель', 'Методист', 'Педагог дополнительного образования'] },
  { id: 'kgu-eco', inst: 'kgu', code: '38.03.01', name: 'Экономика', years: 4, field: 'Экономика', spheres: ['eco'],
    groups: [RUS, MATH, grp(['soc', 'inf'], { soc: 45, inf: 46 })], passing: [176, 181, 186, 190, 194], places: [30, 30, 35, 35, 35], tuition: 150000,
    jobs: ['Экономист', 'Финансовый аналитик', 'Бухгалтер'] },
  { id: 'kgu-law', inst: 'kgu', code: '40.03.01', name: 'Юриспруденция', years: 4, field: 'Право', spheres: ['law'],
    groups: [RUS, grp(['soc'], { soc: 45 }), grp(['hist', 'eng'], { hist: 35, eng: 30 })], passing: [214, 218, 221, 224, 226], places: [20, 20, 20, 20, 20], tuition: 160000,
    jobs: ['Юрист', 'Помощник судьи', 'Юрисконсульт'] },
  { id: 'kgu-bio', inst: 'kgu', code: '06.03.01', name: 'Биология', years: 4, field: 'Биология', spheres: ['bio'],
    groups: [RUS, grp(['chem', 'math'], { chem: 39, math: 39 }), grp(['bio'], { bio: 36 })], passing: [155, 158, 160, 163, 165], places: [20, 20, 25, 25, 25], tuition: 130000,
    jobs: ['Биолог', 'Лаборант-исследователь', 'Эколог'] },
  { id: 'mephi-o-nuc', inst: 'mephi-obninsk', code: '14.03.02', name: 'Ядерная физика и технологии', years: 4, field: 'Ядерная энергетика', spheres: ['eng'],
    groups: [RUS, MATH, grp(['phys'], { phys: 45 })], passing: [223, 226, 230, 231, 233], places: [60, 60, 60, 60, 60], tuition: 260000,
    jobs: ['Инженер-физик', 'Специалист по радиационной безопасности', 'Исследователь'] },
  { id: 'mephi-o-ivt', inst: 'mephi-obninsk', code: '09.03.01', name: 'Информатика и вычислительная техника', years: 4, field: 'Информатика', spheres: ['it'],
    groups: [RUS, MATH, PHYS_INF], passing: [209, 213, 217, 221, 224], places: [35, 35, 40, 40, 40], tuition: 240000,
    jobs: ['Программист', 'Инженер по данным'] },
  { id: 'mephi-o-el', inst: 'mephi-obninsk', code: '13.03.02', name: 'Электроэнергетика и электротехника', years: 4, field: 'Энергетика', spheres: ['eng'],
    groups: [RUS, MATH, grp(['phys', 'inf'], { phys: 41, inf: 46 })], passing: [168, 171, 175, 178, 180], places: [40, 40, 40, 40, 40], tuition: 205000,
    jobs: ['Инженер-энергетик', 'Релейщик', 'Проектировщик'] },
  { id: 'kit-isip', inst: 'kaluga-it-college', code: '09.02.07', name: 'Информационные системы и программирование', level: 'spo', base: 9, years: 3, field: 'Информатика', spheres: ['it'],
    groups: [], passing: [4.1, 4.2, 4.3, 4.4, 4.5], places: [50, 50, 50, 50, 50], tuition: 85000,
    jobs: ['Программист', 'Тестировщик', 'Администратор баз данных'] },
  { id: 'kit-net', inst: 'kaluga-it-college', code: '09.02.06', name: 'Сетевое и системное администрирование', level: 'spo', base: 9, years: 3, field: 'Информатика', spheres: ['it'],
    groups: [], passing: [3.9, 4.0, 4.0, 4.1, 4.2], places: [25, 25, 25, 25, 25], tuition: 80000,
    jobs: ['Системный администратор', 'Сетевой инженер'] },
  { id: 'kit-sec', inst: 'kaluga-it-college', code: '10.02.05', name: 'Обеспечение информационной безопасности автоматизированных систем', level: 'spo', base: 9, years: 4, field: 'Информационная безопасность', spheres: ['it'],
    groups: [], passing: [4.0, 4.1, 4.2, 4.3, 4.3], places: [25, 25, 25, 25, 25], tuition: 90000,
    jobs: ['Специалист по защите информации', 'Администратор безопасности'] },
  { id: 'kped-nach', inst: 'kaluga-ped-college', code: '44.02.02', name: 'Преподавание в начальных классах', level: 'spo', base: 9, years: 3, field: 'Педагогика', spheres: ['edu'],
    groups: [], passing: [3.8, 3.9, 4.0, 4.0, 4.1], places: [50, 50, 50, 50, 50], tuition: 70000,
    jobs: ['Учитель начальных классов', 'Воспитатель группы продлённого дня'] },
  { id: 'kped-doshk', inst: 'kaluga-ped-college', code: '44.02.01', name: 'Дошкольное образование', level: 'spo', base: 9, years: 3, field: 'Педагогика', spheres: ['edu'],
    groups: [], passing: [3.7, 3.8, 3.8, 3.9, 4.0], places: [25, 25, 25, 25, 25], tuition: 65000,
    jobs: ['Воспитатель детского сада', 'Помощник воспитателя'] },
  { id: 'tgu-ivt', inst: 'tgu', code: '09.03.01', name: 'Информатика и вычислительная техника', years: 4, field: 'Информатика', spheres: ['it'],
    groups: [RUS, MATH, PHYS_INF], passing: [196, 200, 203, 207, 210], places: [90, 90, 90, 95, 95], tuition: 175000,
    jobs: ['Программист', 'Разработчик встраиваемых систем'] },
  { id: 'tgu-el', inst: 'tgu', code: '13.03.02', name: 'Электроэнергетика и электротехника', years: 4, field: 'Энергетика', spheres: ['eng'],
    groups: [RUS, MATH, grp(['phys', 'inf'], { phys: 41, inf: 46 })], passing: [160, 163, 165, 168, 171], places: [70, 70, 70, 70, 70], tuition: 160000,
    jobs: ['Инженер-энергетик', 'Электромонтажник-проектировщик'] },
  { id: 'tgu-eco', inst: 'tgu', code: '38.03.01', name: 'Экономика', years: 4, field: 'Экономика', spheres: ['eco'],
    groups: [RUS, MATH, grp(['soc', 'inf'], { soc: 45, inf: 46 })], passing: [170, 174, 176, 180, 183], places: [50, 50, 50, 50, 50], tuition: 140000,
    jobs: ['Экономист', 'Менеджер по планированию'] },
  { id: 'bmstu-ivt', inst: 'bmstu', code: '09.03.01', name: 'Информатика и вычислительная техника', years: 4, field: 'Информатика', spheres: ['it', 'eng'],
    groups: [RUS, MATH, PHYS_INF], passing: [268, 272, 275, 279, 283], places: [150, 150, 160, 160, 160], tuition: 390000,
    jobs: ['Программист', 'Архитектор систем', 'Исследователь ИИ'] },
  { id: 'bmstu-mech', inst: 'bmstu', code: '15.03.06', name: 'Мехатроника и робототехника', years: 4, field: 'Машиностроение', spheres: ['eng', 'it'],
    groups: [RUS, MATH, grp(['phys'], { phys: 55 })], passing: [247, 251, 255, 259, 262], places: [80, 80, 80, 80, 80], tuition: 360000,
    jobs: ['Инженер-робототехник', 'Конструктор'] },
  { id: 'hse-eco', inst: 'hse', code: '38.03.01', name: 'Экономика', years: 4, field: 'Экономика', spheres: ['eco'],
    groups: [RUS, MATH, grp(['eng'], { eng: 50 })], passing: [292, 295, 297, 299, 301], places: [120, 120, 120, 120, 120], tuition: 550000,
    jobs: ['Экономист-аналитик', 'Консультант'] },
  { id: 'hse-se', inst: 'hse', code: '09.03.04', name: 'Программная инженерия', years: 4, field: 'Информатика', spheres: ['it'],
    groups: [RUS, MATH, PHYS_INF], passing: [285, 289, 292, 296, 299], places: [100, 100, 100, 100, 100], tuition: 520000,
    jobs: ['Разработчик', 'Инженер-программист'] },
  { id: 'mephi-nuc', inst: 'mephi', code: '14.03.02', name: 'Ядерная физика и технологии', years: 4, field: 'Ядерная энергетика', spheres: ['eng'],
    groups: [RUS, MATH, grp(['phys'], { phys: 50 })], passing: [262, 266, 270, 273, 277], places: [110, 110, 110, 110, 110], tuition: 400000,
    jobs: ['Инженер-физик', 'Исследователь'] },
  { id: 'oryol-ped', inst: 'oryol-univ', code: '44.03.01', name: 'Педагогическое образование', years: 4, field: 'Педагогика', spheres: ['edu'],
    groups: [grp(['rus'], { rus: 40 }), grp(['soc', 'bio', 'hist'], { soc: 45, bio: 36, hist: 35 })], passing: [125, 127, 130, 131, 133], places: [80, 80, 80, 80, 80], tuition: 105000,
    jobs: ['Учитель', 'Методист'] },
  { id: 'oryol-pi', inst: 'oryol-univ', code: '09.03.03', name: 'Прикладная информатика', years: 4, field: 'Информатика', spheres: ['it'],
    groups: [RUS, MATH, PHYS_INF], passing: [198], from: 2026, places: [40], tuition: 130000,
    jobs: ['Аналитик', 'Разработчик'] },
  { id: 'bgtu-ivt', inst: 'bgtu', code: '09.03.01', name: 'Информатика и вычислительная техника', years: 4, field: 'Информатика', spheres: ['it'],
    groups: [RUS, MATH, PHYS_INF], passing: [], places: [], tuition: 150000,
    jobs: ['Программист'] },
  { id: 'kfu-med', inst: 'kfu', code: '31.05.01', name: 'Лечебное дело', level: 'specialist', years: 6, field: 'Медицина', spheres: ['med', 'bio'],
    groups: [grp(['rus'], { rus: 50 }), grp(['chem'], { chem: 50 }), grp(['bio'], { bio: 50 })], passing: [231, 236, 241, 246, 250], places: [180, 180, 190, 190, 190], tuition: 380000,
    jobs: ['Врач-терапевт', 'Хирург', 'Врач скорой помощи'] },
]

export const programs: Program[] = seeds.map((s) => ({
  id: s.id,
  institutionId: s.inst,
  code: s.code,
  name: s.name,
  level: s.level ?? 'bachelor',
  baseGrade: s.base ?? 11,
  form: 'full',
  years: s.years,
  field: s.field,
  spheres: s.spheres,
  groups: s.groups,
  scoreKind: s.groups.length ? 'exam_sum' : 'certificate_average',
  history: s.passing.length === 0 ? [] : history(s.from ?? 2022, s.passing, s.places).map((row) => s.id === 'kgu-eco' ? { ...row, places: null, paidPlaces: null, totalPlaces: row.places } : row),
  tuition: s.tuition ?? null,
  jobs: s.jobs,
  source: institutions.find((i) => i.id === s.inst)!.source,
}))
