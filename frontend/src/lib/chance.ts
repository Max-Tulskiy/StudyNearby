/**
 * Admission-chance estimate (see openspec change add-admission-chance).
 *
 * TEMPORARY: until the API computes this, the UI runs the same formula on
 * demo data so that every screen can be built and tested.
 */
import type { ExamGroup, Program, SubjectId, YearStat } from '../data/types'

export type ScoreMap = Partial<Record<SubjectId, number>>

export type Chance =
  | { kind: 'high' | 'medium' | 'low'; percent: number; forecast: number; sigma: number }
  | { kind: 'below-minimum'; subject: SubjectId }
  | { kind: 'missing-score'; subject: SubjectId }
  | { kind: 'few-data'; lastPassing: number; lastYear: number; above: boolean }
  | { kind: 'no-data' }

export const HIGH = 0.75
export const LOW = 0.4
export const MIN_SIGMA_EXAM = 5
export const MIN_SIGMA_CERT = 0.1
export const DECAY = 0.7
export const MAX_YEARS = 5

/** Standard normal CDF (Abramowitz–Stegun 7.1.26 via erf). */
export function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1
  const x = Math.abs(z) / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * x)
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t
  const erf = 1 - poly * Math.exp(-x * x)
  return 0.5 * (1 + sign * erf)
}

export function forecastPassing(history: YearStat[]): { forecast: number; sigma: number; years: number } {
  const recent = [...history].sort((a, b) => b.year - a.year).slice(0, MAX_YEARS)
  let weight = 1
  let sum = 0
  let total = 0
  for (const stat of recent) {
    sum += weight * stat.passing
    total += weight
    weight *= DECAY
  }
  const forecast = sum / total
  const mean = recent.reduce((s, v) => s + v.passing, 0) / recent.length
  const variance = recent.reduce((s, v) => s + (v.passing - mean) ** 2, 0) / recent.length
  return { forecast, sigma: Math.sqrt(variance), years: recent.length }
}

/** Best score per group; reports the first group the student cannot cover. */
export function studentSum(
  groups: ExamGroup[],
  scores: ScoreMap,
  achievementPoints = 0,
): { sum: number } | { missing: SubjectId } {
  let sum = 0
  for (const group of groups) {
    const known = group.subjects.map((s) => scores[s]).filter((v): v is number => v !== undefined)
    if (known.length === 0) return { missing: group.subjects[0] }
    sum += Math.max(...known)
  }
  return { sum: sum + Math.min(achievementPoints, 10) }
}

export function belowMinimum(groups: ExamGroup[], scores: ScoreMap): SubjectId | undefined {
  for (const group of groups) {
    for (const [subject, min] of Object.entries(group.min ?? {}) as [SubjectId, number][]) {
      const score = scores[subject]
      if (score !== undefined && score < min) return subject
    }
  }
  return undefined
}

export function estimateChance(
  program: Pick<Program, 'groups' | 'history'>,
  scores: ScoreMap,
  achievementPoints: number,
  certificateAverage?: number,
): Chance {
  const isCertificate = program.groups.length === 0
  if (!isCertificate) {
    const low = belowMinimum(program.groups, scores)
    if (low) return { kind: 'below-minimum', subject: low }
  }

  const history = program.history
  let student: number
  if (isCertificate) {
    if (certificateAverage === undefined) return { kind: 'missing-score', subject: 'rus' }
    student = certificateAverage
  } else {
    const result = studentSum(program.groups, scores, achievementPoints)
    if ('missing' in result) return { kind: 'missing-score', subject: result.missing }
    student = result.sum
  }

  if (history.length === 0) return { kind: 'no-data' }
  if (history.length === 1) {
    const only = history[0]
    return { kind: 'few-data', lastPassing: only.passing, lastYear: only.year, above: student >= only.passing }
  }

  const { forecast, sigma: rawSigma } = forecastPassing(history)
  const sigma = Math.max(rawSigma, isCertificate ? MIN_SIGMA_CERT : MIN_SIGMA_EXAM)
  const p = normalCdf((student - forecast) / sigma)
  const kind = p > HIGH ? 'high' : p >= LOW ? 'medium' : 'low'
  return { kind, percent: Math.round(p * 100), forecast, sigma }
}

/** Years in which the student's sum would have been enough. */
export function yearsWouldPass(history: YearStat[], student: number): { passed: number[]; failed: number[] } {
  const passed: number[] = []
  const failed: number[] = []
  for (const stat of [...history].sort((a, b) => a.year - b.year)) {
    ;(student >= stat.passing ? passed : failed).push(stat.year)
  }
  return { passed, failed }
}
