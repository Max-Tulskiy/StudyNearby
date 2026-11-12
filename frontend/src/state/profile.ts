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
  dorm: boolean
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
  priorities: { budgetOnly: false, dorm: false, form: 'any' },
  relocate: 'near',
  step: 0,
  answered: false,
}

export function migrateProfile(stored: Profile): Profile {
  // A profile saved by an older version may lack fields added since.
  const profile: Profile = { ...emptyProfile, ...stored, priorities: { ...emptyProfile.priorities, ...stored.priorities } }
  if (profile.cityId && !/^\d+$/.test(profile.cityId)) {
    return { ...profile, cityId: undefined, cityApprox: false, cityConfirmed: false, citySkipped: false, regionCode: undefined }
  }
  return profile
}

export const profileStore = createStore<Profile>('postupay.profile', emptyProfile)
profileStore.set(migrateProfile(profileStore.get()))
export const useProfile = () => useStore(profileStore)

export function updateProfile(patch: Partial<Profile>) {
  profileStore.set((p) => ({ ...p, ...patch }))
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
