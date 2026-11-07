export type SubjectId =
  | 'rus' | 'math' | 'phys' | 'inf' | 'chem' | 'bio' | 'hist' | 'soc' | 'eng' | 'lit' | 'geo' | 'creative' | 'professional' | 'physical'

export type Sphere =
  | 'it' | 'med' | 'eng' | 'edu' | 'eco' | 'art' | 'law' | 'bio' | 'lang' | 'sport' | 'media' | 'service'

export type InstitutionType = 'university' | 'branch' | 'college' | 'technikum' | 'unclassified'
export type ProgramLevel = 'bachelor' | 'specialist' | 'spo'
export type StudyForm = 'full' | 'part' | 'extramural'
export type Verification = 'auto' | 'reviewed'

export type Region = {
  code: string
  name: string
  /** Regions sharing a border. */
  neighbors: string[]
  /** Large centres that students consider reachable although not bordering. */
  hubs: string[]
}

export type City = {
  id: string
  name: string
  regionCode: string
  regionName: string
  lat: number
  lon: number
}

export type Source = {
  url: string
  retrievedAt: string // ISO date
  status: Verification
  name: string
}

export type OpenDay = { date: string; url?: string }

export type Institution = {
  id: string
  name: string
  shortName: string
  type: InstitutionType
  parentId?: string
  parentName?: string
  parentWebsite?: string
  cityId?: string
  address: string
  /** The building, when the address is known precisely (geocoded with OpenStreetMap Nominatim). */
  point?: { lat: number; lon: number }
  website: string
  dorm: boolean | null
  accredited: boolean
  /** "basic" = register data only; "full" = admission data collected. */
  detail: 'basic' | 'full'
  /** Directions known from open sources when no programme data is collected. */
  knownDirections: string[]
  source: Source
  openDays: OpenDay[]
}

export type ExamGroup = {
  /** Any ONE of these subjects satisfies the group. */
  subjects: SubjectId[]
  /** Minimum score per subject, if the programme sets one. */
  min?: Partial<Record<SubjectId, number>>
}

export type YearStat = { year: number; passing: number | null; average: number | null; places: number | null; paidPlaces: number | null; totalPlaces?: number | null; tuition: number | null }

export type Program = {
  id: string
  institutionId: string
  code: string
  name: string
  level: ProgramLevel
  baseGrade: 9 | 11
  form: StudyForm
  years: number | null
  field: string
  spheres: Sphere[]
  /** Empty for programmes admitted by certificate average. */
  groups: ExamGroup[]
  scoreKind: 'exam_sum' | 'certificate_average'
  history: YearStat[]
  tuition: number | null
  jobs: string[]
  source: Source
}

export type Article = {
  slug: string
  title: string
  summary: string
  minutes: number
  body: string[]
}
