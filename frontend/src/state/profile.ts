import type { Sphere, SubjectId } from '../data/types'
import { createStore, useStore } from './createStore'

export type Status = 'g8' | 'g9' | 'g10' | 'g11' | 'graduate' | 'college'
export type Level = 'university' | 'college' | 'unknown'
export type Relocate = 'city' | 'region' | 'near' | 'all'
export type FormPref = 'full' | 'part' | 'any'

export type ExamEntry = {
  subject: SubjectId
  kind: 'taken' | 'planned'
  score?: number
}

export type Priorities = {
  budgetOnly: boolean
  form: FormPref
  maxTuition?: number
}

export type AptitudeResult = {
  scores: Record<AptitudeType, number>
  leaders: AptitudeType[]
}

export type AptitudeType = 'nature' | 'tech' | 'people' | 'sign' | 'art'

export type Profile = {
  cityId?: string
  /** True when the city was inferred from the network, not confirmed by the user. */
  cityApprox?: boolean
  cityConfirmed?: boolean
  /** The student chose to continue without a city. */
  citySkipped?: boolean
  /** Region only, when the city is not in the list. */
  regionCode?: string
  status?: Status
  level?: Level
  exams: ExamEntry[]
  certAvg?: number
  achievements: string[]
  spheres: Sphere[]
  priorities: Priorities
  relocate: Relocate
  aptitude?: AptitudeResult
  /** Wizard progress, so the student can return to the same step. */
  step: number
  answered: boolean
}



export const emptyProfile: Profile = {
  exams: [],
  achievements: [],
  spheres: [],
  priorities: { budgetOnly: false, form: 'any' },
  relocate: 'near',
  step: 0,
  answered: false,
}

type Loose = Record<string, unknown>
const isRecord = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v)
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const optString = (v: unknown) => (typeof v === 'string' ? v : undefined)
const optBool = (v: unknown) => (typeof v === 'boolean' ? v : undefined)

/** A profile from localStorage: saved by an older version (fields missing), or edited, or corrupted.
 * Whatever has the wrong type falls back to its default, so the application always starts. */
export function migrateProfile(stored: unknown): Profile {
  const s = isRecord(stored) ? stored : {}
  const p = isRecord(s.priorities) ? s.priorities : {}
  const one = <T extends string>(v: unknown, allowed: readonly T[], fallback?: T) => (allowed.includes(v as T) ? (v as T) : fallback)
  const profile: Profile = {
    ...emptyProfile,
    cityId: optString(s.cityId),
    cityApprox: optBool(s.cityApprox),
    cityConfirmed: optBool(s.cityConfirmed),
    citySkipped: optBool(s.citySkipped),
    regionCode: optString(s.regionCode),
    status: one(s.status, ['g8', 'g9', 'g10', 'g11', 'graduate', 'college'] as const),
    level: one(s.level, ['university', 'college', 'unknown'] as const),
    exams: (Array.isArray(s.exams) ? s.exams : []).filter(
      (e): e is ExamEntry => isRecord(e) && typeof e.subject === 'string' && (e.kind === 'taken' || e.kind === 'planned') &&
        (e.score === undefined || (typeof e.score === 'number' && e.score >= 0 && e.score <= 100)),
    ),
    certAvg: typeof s.certAvg === 'number' && s.certAvg >= 3 && s.certAvg <= 5 ? s.certAvg : undefined,
    achievements: strings(s.achievements),
    spheres: strings(s.spheres) as Sphere[],
    priorities: {
      budgetOnly: optBool(p.budgetOnly) ?? false,
      form: one(p.form, ['full', 'part', 'any'] as const, 'any') ?? 'any',
      maxTuition: typeof p.maxTuition === 'number' && p.maxTuition > 0 ? p.maxTuition : undefined,
    },
    relocate: one(s.relocate, ['city', 'region', 'near', 'all'] as const, 'near') ?? 'near',
    aptitude: isRecord(s.aptitude) ? (s.aptitude as AptitudeResult) : undefined,
    step: Number.isInteger(s.step) && (s.step as number) >= 0 ? (s.step as number) : 0,
    answered: optBool(s.answered) ?? false,
  }
  if (profile.cityId && !/^\d+$/.test(profile.cityId)) {
    return { ...profile, cityId: undefined, cityApprox: false, cityConfirmed: false, citySkipped: false, regionCode: undefined }
  }
  return profile
}

const emptyProfileJson = JSON.stringify(emptyProfile)
export const hasProfileData = (profile: Profile) => JSON.stringify(profile) !== emptyProfileJson

export const profileStore = createStore('postupay.profile', emptyProfile, 1, migrateProfile)
export const useProfile = () => useStore(profileStore)

export function updateProfile(patch: Partial<Profile> | ((profile: Profile) => Partial<Profile> | undefined)) {
  profileStore.set((p) => {
    const changes = typeof patch === 'function' ? patch(p) : patch
    return changes ? { ...p, ...changes } : p
  })
}

/** A new pass of the questionnaire starts from empty answers: an answer left from the previous
 * pass (scores, a level) would otherwise shape the results without the student seeing it.
 * The city and the aptitude test are not questionnaire answers and stay. */
export function startNewAnswers() {
  profileStore.set((p) => ({
    ...emptyProfile,
    cityId: p.cityId, cityApprox: p.cityApprox, cityConfirmed: p.cityConfirmed,
    citySkipped: p.citySkipped, regionCode: p.regionCode, aptitude: p.aptitude,
    answered: p.answered,
  }))
}

/** Answers of steps the student's class does not show are dropped when the questionnaire ends. */
export function finishAnswers(p: Profile): Profile {
  const early = p.status === 'g8' || p.status === 'g9'
  return { ...p, exams: early ? [] : p.exams, answered: true, step: 0 }
}

/** Individual achievements and the points they usually give (capped at 10). */
export const achievementList = [
  { id: 'gto', label: 'Золотой значок ГТО', hint: 'Часто +2…5 баллов', points: 3 },
  { id: 'honors', label: 'Аттестат с отличием', points: 3 },
  { id: 'olympiad', label: 'Призёр или победитель олимпиады', hint: 'Перечневой или региональной', points: 5 },
  { id: 'volunteer', label: 'Волонтёрство', points: 1 },
  { id: 'essay', label: 'Итоговое сочинение с отметкой', points: 2 },
] as const

export function achievementPoints(ids: string[]): number {
  const total = achievementList.filter((a) => ids.includes(a.id)).reduce((s, a) => s + a.points, 0)
  return Math.min(total, 10)
}

export function scoresFromProfile(profile: Profile): Partial<Record<SubjectId, number>> {
  const out: Partial<Record<SubjectId, number>> = {}
  for (const e of profile.exams) if (e.score !== undefined) out[e.subject] = e.score
  return out
}

export const statusLabels: Record<Status, string> = {
  g8: '8 класс',
  g9: '9 класс',
  g10: '10 класс',
  g11: '11 класс',
  graduate: 'Уже окончил школу',
  college: 'Учусь в колледже',
}
