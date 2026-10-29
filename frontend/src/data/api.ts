/**
 * Data access used by the screens. TEMPORARY: it answers from the demo
 * fixtures so the interface can be built first; the real API replaces the
 * bodies of these functions without changing their shapes.
 */
import { articles } from './articles'
import { cities, institutions, programs, regions } from './fixtures'
import type { City, Institution, Program, Region, Sphere, SubjectId } from './types'
import { distanceKm, proximityTier, type Tier } from '../lib/geo'
import { estimateChance, studentSum, type Chance } from '../lib/chance'
import {
  achievementPoints, scoresFromProfile, type Profile,
} from '../state/profile'

export const regionMap = new Map<string, Region>(regions.map((r) => [r.code, r]))
const cityMap = new Map<string, City>(cities.map((c) => [c.id, c]))
const institutionMap = new Map<string, Institution>(institutions.map((i) => [i.id, i]))
const programMap = new Map<string, Program>(programs.map((p) => [p.id, p]))

export const getCity = (id?: string) => (id ? cityMap.get(id) : undefined)
export const getRegion = (code?: string) => (code ? regionMap.get(code) : undefined)

const normalize = (s: string) =>
  s.toLowerCase().replace(/ё/g, 'е').replace(/^(г|пос|п|с|д)\.?\s+/, '').trim()

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
  }
  return dp[a.length][b.length]
}

/** Typo-tolerant city search: prefix first, then substring, then one typo. */
export function searchCities(query: string, limit = 5): City[] {
  const q = normalize(query)
  if (!q) return []
  const scored: { city: City; score: number }[] = []
  for (const city of cities) {
    const name = normalize(city.name)
    let score = Infinity
    if (name.startsWith(q)) score = 0
    else if (name.includes(q)) score = 1
    else if (q.length >= 3 && editDistance(q, name.slice(0, q.length + 1)) <= 1) score = 2
    else if (q.length >= 3 && editDistance(q, name) <= 1) score = 2
    if (score < Infinity) scored.push({ city, score })
  }
  return scored.sort((a, b) => a.score - b.score || a.city.name.localeCompare(b.city.name, 'ru')).slice(0, limit).map((s) => s.city)
}

export function nearestCity(lat: number, lon: number): City | undefined {
  let best: City | undefined
  let bestKm = Infinity
  for (const city of cities) {
    const km = distanceKm({ lat, lon }, city) ?? Infinity
    if (km < bestKm) {
      best = city
      bestKm = km
    }
  }
  return best
}

/** Demo stand-in for the offline geo-IP lookup. */
export const approxCityByNetwork = (): City | undefined => cityMap.get('kaluga')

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
  institution: Institution
  city: City
  region: Region
  tier: Tier
  distance?: number
  programs: Program[]
  budgetPlaces: number
}

function latestPlaces(p: Program): number {
  return [...p.history].sort((a, b) => b.year - a.year)[0]?.places ?? 0
}

export function institutionViews(profile: Profile, filters: Filters): InstitutionView[] {
  const user = getCity(profile.cityId)
  const userRegion = user?.regionCode ?? profile.regionCode
  const q = filters.query ? normalize(filters.query) : ''
  const views: InstitutionView[] = []
  for (const institution of institutions) {
    const city = cityMap.get(institution.cityId)!
    const region = regionMap.get(city.regionCode)!
    const tier = proximityTier(userRegion, city.regionCode, regionMap)
    const progs = programs.filter((p) => p.institutionId === institution.id)

    if (userRegion) {
      if (filters.scope === 'own' && tier !== 0) continue
      if (filters.scope === 'near' && tier > 2) continue
    }
    if (filters.types?.length && !filters.types.includes(institution.type)) continue
    if (filters.regionCode && city.regionCode !== filters.regionCode) continue
    if (filters.dorm && !institution.dorm) continue
    if (filters.baseGrade && !progs.some((p) => p.baseGrade === filters.baseGrade)) continue
    if (filters.spheres?.length && !progs.some((p) => p.spheres.some((s) => filters.spheres!.includes(s)))) continue
    if (filters.subjects?.length && !progs.some((p) => p.groups.some((g) => g.subjects.some((s) => filters.subjects!.includes(s))))) continue
    if (filters.budget && !progs.some((p) => latestPlaces(p) > 0)) continue
    if (q) {
      const hay = [institution.name, institution.shortName, city.name, ...progs.map((p) => p.name), ...progs.flatMap((p) => p.jobs), ...(institution.knownDirections ?? [])]
        .map(normalize)
      const words = q.split(/\s+/)
      const match = words.every((w) => hay.some((h) => h.includes(w) || (w.length >= 4 && h.split(/\s+/).some((hw) => editDistance(w, hw.slice(0, w.length)) <= 1))))
      if (!match) continue
    }
    views.push({
      institution, city, region, tier,
      distance: distanceKm(user, city),
      programs: progs,
      budgetPlaces: progs.reduce((s, p) => s + latestPlaces(p), 0),
    })
  }
  return views.sort(
    (a, b) =>
      a.tier - b.tier ||
      (a.distance ?? Infinity) - (b.distance ?? Infinity) ||
      Number(b.institution.detail === 'full') - Number(a.institution.detail === 'full') ||
      a.institution.name.localeCompare(b.institution.name, 'ru'),
  )
}

export const getInstitution = (id: string) => institutionMap.get(id)
export const getProgram = (id: string) => programMap.get(id)
export const programsOf = (institutionId: string) => programs.filter((p) => p.institutionId === institutionId)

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

export function programView(program: Program, profile: Profile): ProgramView {
  const institution = institutionMap.get(program.institutionId)!
  const city = cityMap.get(institution.cityId)!
  const user = getCity(profile.cityId)
  const tier = proximityTier(user?.regionCode ?? profile.regionCode, city.regionCode, regionMap)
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
    distance: distanceKm(user, city),
    chance,
    studentSum: sum && 'sum' in sum ? sum.sum : undefined,
    reasons: reasons.slice(0, 2),
    interestMatch,
    budgetPlaces: latestPlaces(program),
  }
}

import { sphereNames } from './labels'
const sphereLabel = (s: Sphere) => sphereNames[s]

export type Recommendation = {
  items: ProgramView[]
  /** Programmes removed by one constraint, to offer relaxing it. */
  removedBy: Record<'relocate' | 'budget' | 'dorm' | 'level' | 'exams', number>
  eligibilityApplied: boolean
}

function levelAllows(program: Program, institution: Institution, profile: Profile): boolean {
  const early = profile.status === 'g8' || profile.status === 'g9'
  if (early) return program.baseGrade === 9
  if (profile.level === 'university') return program.level !== 'spo'
  if (profile.level === 'college') return program.level === 'spo'
  void institution
  return true
}

export function recommend(profile: Profile, order: Order = 'chance', extra?: { regionCode?: string }): Recommendation {
  const user = getCity(profile.cityId)
  const subjects = profile.exams.map((e) => e.subject)
  const eligibilityApplied = subjects.length > 0
  const removedBy = { relocate: 0, budget: 0, dorm: 0, level: 0, exams: 0 }
  const items: ProgramView[] = []

  for (const program of programs) {
    const view = programView(program, profile)
    const { institution, city } = view

    if (!levelAllows(program, institution, profile)) { removedBy.level++; continue }
    if (eligibilityApplied && program.groups.length > 0 && hasEveryGroup(program, subjects)) { removedBy.exams++; continue }
    if (extra?.regionCode && city.regionCode !== extra.regionCode) continue

    const reloc = profile.relocate
    const hasPlace = Boolean(user ?? profile.regionCode)
    const out =
      hasPlace &&
      ((reloc === 'city' && user && city.id !== user.id) ||
        (reloc === 'region' && view.tier !== 0) ||
        (reloc === 'near' && view.tier > 2))
    if (out) { removedBy.relocate++; continue }

    const p = profile.priorities
    if (p.budgetOnly && view.budgetPlaces <= 0) { removedBy.budget++; continue }
    if (p.dorm && !institution.dorm) { removedBy.dorm++; continue }
    if (p.maxTuition && !p.budgetOnly && view.budgetPlaces <= 0 && (program.tuition ?? 0) > p.maxTuition) continue
    if (p.form !== 'any' && program.form !== p.form) continue

    items.push(view)
  }

  const key = (v: ProgramView) => {
    switch (order) {
      case 'chance': return [-chanceRank(v.chance), v.tier, v.distance ?? Infinity, -v.interestMatch]
      case 'proximity': return [v.tier, v.distance ?? Infinity, -chanceRank(v.chance), -v.interestMatch]
      case 'interest': return [-v.interestMatch, v.tier, -chanceRank(v.chance), v.distance ?? Infinity]
    }
  }
  items.sort((a, b) => {
    const ka = key(a)
    const kb = key(b)
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i]
    return a.program.name.localeCompare(b.program.name, 'ru')
  })
  return { items, removedBy, eligibilityApplied }
}

/** How many programmes a relaxation would add (for the empty-result advice). */
export function relaxationCounts(profile: Profile): { nearRegions: number; ownRegion: number; colleges: number } {
  const base = recommend({ ...profile, relocate: profile.relocate }).items.length
  const near = recommend({ ...profile, relocate: 'near' }).items.length
  const region = recommend({ ...profile, relocate: 'region' }).items.length
  const withColleges = recommend({ ...profile, level: 'unknown' }).items.length
  return { nearRegions: Math.max(near - base, 0), ownRegion: Math.max(region - base, 0), colleges: Math.max(withColleges - base, 0) }
}

export const listArticles = () => articles
export const getArticle = (slug: string) => articles.find((a) => a.slug === slug)

export function cityStats(cityId: string): { inCity: number; inRegion: number; inNear: number } {
  const city = cityMap.get(cityId)!
  const base: Profile = { exams: [], achievements: [], spheres: [], priorities: { budgetOnly: false, dorm: false, form: 'any' }, relocate: 'near', step: 0, answered: false, cityId }
  const all = institutionViews(base, { scope: 'all' })
  return {
    inCity: all.filter((v) => v.city.id === city.id).length,
    inRegion: all.filter((v) => v.tier === 0).length,
    inNear: all.filter((v) => v.tier === 1 || v.tier === 2).length,
  }
}

/**
 * Map point of an institution. DEMO: real coordinates come with geocoded
 * addresses; here full institutions get the city centre plus a stable offset
 * so pins do not sit on top of each other, and basic ones have no point.
 */
export function institutionPoint(institution: Institution): { lat: number; lon: number } | undefined {
  if (institution.detail === 'basic') return undefined
  const city = cityMap.get(institution.cityId)
  if (!city) return undefined
  let h = 0
  for (const ch of institution.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const dx = (((h % 97) / 97) - 0.5) * 0.04
  const dy = ((((h >> 7) % 89) / 89) - 0.5) * 0.025
  return { lat: city.lat + dy, lon: city.lon + dx }
}
