export type SubjectId =
  | 'rus' | 'math' | 'phys' | 'inf' | 'chem' | 'bio' | 'hist' | 'soc' | 'eng' | 'lit' | 'geo'

export type Sphere =
  | 'it' | 'med' | 'eng' | 'edu' | 'eco' | 'art' | 'law' | 'bio' | 'lang' | 'sport' | 'media' | 'service'

export type InstitutionType = 'university' | 'branch' | 'college' | 'technikum'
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
  lat: number
  lon: number
}

export type Source = {
  url: string
  retrievedAt: string // ISO date
  status: Verification
}

export type OpenDay = { date: string; url?: string }

export type Institution = {
  id: string
  name: string
  shortName: string
  type: InstitutionType
  parentName?: string
  cityId: string
  address: string
  website: string
  dorm: boolean
  accredited: boolean
  /** "basic" = register data only; "full" = admission data collected. */
  detail: 'basic' | 'full'
  /** Directions known from open sources when no programme data is collected. */
  knownDirections?: string[]
  source: Source
  openDays: OpenDay[]
}

export type ExamGroup = {
  /** Any ONE of these subjects satisfies the group. */
  subjects: SubjectId[]
  /** Minimum score per subject, if the programme sets one. */
  min?: Partial<Record<SubjectId, number>>
}

export type YearStat = { year: number; passing: number; places: number }

export type Program = {
  id: string
  institutionId: string
  code: string
  name: string
  level: ProgramLevel
  baseGrade: 9 | 11
  form: StudyForm
  years: number
  field: string
  spheres: Sphere[]
  /** Empty for programmes admitted by certificate average. */
  groups: ExamGroup[]
  history: YearStat[]
  tuition?: number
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
