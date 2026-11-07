import { articles } from './articles'
import { getJson, type Params } from './http'
import { sphereNames } from './labels'
import type { City, Institution, Program, Region, Sphere, SubjectId } from './types'
import { distanceKm, proximityTier, type Tier } from '../lib/geo'
import { estimateChance, studentSum, type Chance } from '../lib/chance'
import { achievementPoints, scoresFromProfile, type Profile } from '../state/profile'

export const regionMap = new Map<string, Region>()
const cityMap = new Map<string, City>()
export const getCity = (id?: string) => id ? cityMap.get(id) : undefined
export const getRegion = (code?: string) => code ? regionMap.get(code) : undefined
export const rememberCity = (city?: City) => { if (city) cityMap.set(city.id, city); return city }
const unknownCity: City = { id: '', name: 'Город не указан', regionCode: '', regionName: '', lat: 0, lon: 0 }
async function cityFor(institution: Institution, city?: City): Promise<City> {
  if (city) return rememberCity(city)!
  if (institution.cityId) return getCity(institution.cityId) ?? await fetchCity(institution.cityId).catch(() => unknownCity)
  return unknownCity
}
let referencePromise: Promise<void> | undefined
export function loadReference(): Promise<void> {
  if (regionMap.size) return Promise.resolve()
  try { const cached = localStorage.getItem('postupay.regions'); if (cached) { for (const region of JSON.parse(cached) as Region[]) regionMap.set(region.code, region); return Promise.resolve() } } catch { /* storage may be unavailable */ }
  referencePromise ??= getJson<Region[]>('regions').then((regions) => { for (const region of regions) regionMap.set(region.code, region); try { localStorage.setItem('postupay.regions', JSON.stringify(regions)) } catch { /* storage may be unavailable */ } }).catch((error: unknown) => { referencePromise = undefined; throw error })
  return referencePromise
}
export async function fetchCity(id: string): Promise<City> { return rememberCity(await getJson<City>(`cities/${encodeURIComponent(id)}`))! }
export async function searchCities(q: string): Promise<City[]> {
  const cities = await getJson<City[]>('cities', { q })
  cities.forEach(rememberCity)
  return cities
}
export async function nearestCity(lat: number, lon: number): Promise<City> {
  return rememberCity(await getJson<City>('cities/nearest', { lat, lon }))!
}
export const approxCityByNetwork = (): undefined => undefined
export async function cityStats(id: string): Promise<{ inCity: number; inRegion: number; inNear: number }> {
  return getJson(`cities/${encodeURIComponent(id)}/stats`)
}

export type Filters = {
  scope: 'own' | 'near' | 'all'
  query?: string
  types?: Institution['type'][]
  baseGrade?: 9 | 11
  regionCode?: string
  spheres?: Sphere[]
  subjects?: SubjectId[]
  budget?: boolean
  dorm?: boolean
}
export type InstitutionView = {
  institution: Institution; city: City; region?: Region; tier: Tier; distance?: number | null
  programCount: number; budgetPlaces: number
}
type InstitutionSummary = { institution: Institution; city?: City; tier: Tier; distanceKm: number | null; programCount: number; budgetPlaces: number }
type Page<T> = { total: number; items: T[] }
export async function institutionViews(profile: Profile, filters: Filters, offset = 0): Promise<Page<InstitutionView>> {
  const params: Params = { cityId: profile.cityId, region: profile.cityId ? undefined : profile.regionCode, scope: filters.scope, q: filters.query,
    type: filters.types, base: filters.baseGrade, budget: filters.budget || undefined, sphere: filters.spheres, subject: filters.subjects,
    inRegion: filters.regionCode, limit: 50, offset }
  const page = await getJson<Page<InstitutionSummary>>('institutions', params)
  const items = await Promise.all(page.items.map(async (item) => { const city = await cityFor(item.institution, item.city); return { institution: item.institution, city, region: getRegion(city.regionCode), tier: item.tier, distance: item.distanceKm, programCount: item.programCount, budgetPlaces: item.budgetPlaces } }))
  return { total: page.total, items: items.filter((item) => !filters.dorm || item.institution.dorm === true) }
}
export async function getInstitution(id: string): Promise<{ institution: Institution; city?: City; programs: Program[] }> {
  const result = await getJson<{ institution: Institution; city?: City; programs: Program[] }>(`institutions/${encodeURIComponent(id)}`)
  result.city = await cityFor(result.institution, result.city)
  return result
}
export async function programsOf(id: string): Promise<Program[]> { return (await getInstitution(id)).programs }
export async function getProgram(id: string): Promise<{ program: Program; institution: Institution; city?: City }> {
  const result = await getJson<{ program: Program; institution: Institution; city?: City }>(`programs/${encodeURIComponent(id)}`)
  result.city = await cityFor(result.institution, result.city)
  return result
}
function latestStat(p: Program) { return [...p.history].sort((a, b) => b.year - a.year)[0] }
function latestPlaces(p: Program): number { return latestStat(p)?.places ?? 0 }
export type ProgramView = {
  program: Program
  institution: Institution
  city: City
  tier: Tier
  distance?: number
  chance?: Chance
  studentSum?: number
  reasons: string[]
  interestMatch: number
  budgetPlaces: number
  totalPlaces?: number | null
}

export type Order = 'chance' | 'proximity' | 'interest'

const chanceRank = (c?: Chance) => {
  if (!c) return 0
  switch (c.kind) {
    case 'high': return 5 + c.percent / 100
    case 'medium': return 4 + c.percent / 100
    case 'low': return 3 + c.percent / 100
    case 'few-data': return c.above ? 2.5 : 2
    case 'no-data': case 'missing-score': return 1
    case 'below-minimum': return 0
  }
}

/** Does the student have, taken or planned, a subject for every exam group? */
function hasEveryGroup(program: Program, subjects: SubjectId[]): SubjectId[] | null {
  const missing: SubjectId[] = []
  for (const group of program.groups) {
    if (!group.subjects.some((s) => subjects.includes(s))) missing.push(group.subjects[0])
  }
  return missing.length ? missing : null
}

export function programView(program: Program, profile: Profile, institution: Institution, city: City, suppliedTier?: Tier, suppliedDistance?: number | null): ProgramView {
  rememberCity(city)
  const user = getCity(profile.cityId)
  const tier = suppliedTier ?? proximityTier(user?.regionCode ?? profile.regionCode, city.regionCode, regionMap)
  const scores = scoresFromProfile(profile)
  const points = achievementPoints(profile.achievements)
  const haveScores = Object.keys(scores).length > 0 || profile.certAvg !== undefined
  const chance = haveScores ? estimateChance(program, scores, points, profile.certAvg) : undefined
  const sum = program.groups.length ? studentSum(program.groups, scores, points) : undefined
  const subjects = profile.exams.map((e) => e.subject)
  const interestMatch = program.spheres.filter((s) => profile.spheres.includes(s)).length
  const reasons: string[] = []
  if (program.groups.length === 0) reasons.push('Вступительных испытаний нет, конкурс по аттестату')
  else if (subjects.length && !hasEveryGroup(program, subjects)) reasons.push('Есть все нужные экзамены')
  if (tier === 0) reasons.push('В твоём регионе')
  if (interestMatch > 0) {
    reasons.push(`Подходит к интересу: ${program.spheres.filter((s) => profile.spheres.includes(s)).map((s) => sphereLabel(s)).join(', ')}`)
  }
  return {
    program, institution, city, tier,
    distance: suppliedDistance ?? distanceKm(user, institution.point ?? city),
    chance,
    studentSum: sum && 'sum' in sum ? sum.sum : undefined,
    reasons: reasons.slice(0, 2),
    interestMatch,
    budgetPlaces: latestPlaces(program),
    totalPlaces: latestStat(program)?.places == null ? latestStat(program)?.totalPlaces : null,
  }
}

const sphereLabel = (s: Sphere) => sphereNames[s]

export type Recommendation = { items: ProgramView[]; removedBy: Record<'relocate' | 'budget' | 'dorm' | 'level' | 'exams', number>; eligibilityApplied: boolean; total: number }
function recommendationParams(profile: Profile, extra?: { regionCode?: string }): Params {
  const scope = { city: 'city', region: 'own', near: 'near', all: 'all' }[profile.relocate]
  return { cityId: profile.cityId, region: profile.cityId ? undefined : profile.regionCode, scope,
    level: profile.level && profile.level !== 'unknown' ? profile.level : 'any',
    base: profile.status === 'g8' || profile.status === 'g9' ? 9 : undefined,
    budget: profile.priorities.budgetOnly || undefined,
    form: profile.priorities.form !== 'any' ? profile.priorities.form : undefined,
    subject: profile.exams.map((e) => e.subject), inRegion: extra?.regionCode, limit: 1000 }
}
type Candidate = { program: Program; institution: Institution; city?: City; tier: Tier; distanceKm: number | null }
export async function recommend(profile: Profile, order: Order = 'chance', extra?: { regionCode?: string }): Promise<Recommendation> {
  const response = await getJson<Page<Candidate>>('programs', recommendationParams(profile, extra))
  const candidates = await Promise.all(response.items.map(async (x) => ({ ...x, city: await cityFor(x.institution, x.city) })))
  const items = candidates.map((x) => programView(x.program, profile, x.institution, x.city, x.tier, x.distanceKm))
    .filter((v) => (!profile.priorities.dorm || v.institution.dorm === true) &&
      (!profile.priorities.maxTuition || profile.priorities.budgetOnly || v.budgetPlaces > 0 || (v.program.tuition ?? 0) <= profile.priorities.maxTuition))
  const key = (v: ProgramView) => order === 'chance' ? [-chanceRank(v.chance), v.tier, v.distance ?? Infinity, -v.interestMatch] :
    order === 'proximity' ? [v.tier, v.distance ?? Infinity, -chanceRank(v.chance), -v.interestMatch] :
      [-v.interestMatch, v.tier, -chanceRank(v.chance), v.distance ?? Infinity]
  items.sort((a, b) => { const x = key(a), y = key(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return a.program.name.localeCompare(b.program.name, 'ru') })
  return { items, total: response.total, removedBy: { relocate: 0, budget: 0, dorm: 0, level: 0, exams: 0 }, eligibilityApplied: profile.exams.length > 0 }
}
export async function relaxationCounts(profile: Profile): Promise<{ nearRegions: number; ownRegion: number; colleges: number }> {
  const count = async (patch: Partial<Profile>) => (await getJson<Page<Candidate>>('programs', recommendationParams({ ...profile, ...patch }))).total
  const [base, near, region, colleges] = await Promise.all([count({}), count({ relocate: 'near' }), count({ relocate: 'region' }), count({ level: 'unknown' })])
  return { nearRegions: Math.max(near - base, 0), ownRegion: Math.max(region - base, 0), colleges: Math.max(colleges - base, 0) }
}
export const institutionPoint = (i: Institution) => i.point
export const listArticles = () => articles
export const getArticle = (slug: string) => articles.find((a) => a.slug === slug)
