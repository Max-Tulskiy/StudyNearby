import { describe, expect, it } from 'vitest'
import type { ExamGroup, YearStat } from '../data/types'
import { estimateChance, forecastPassing, normalCdf, studentSum, yearsWouldPass } from './chance'

const history = (values: number[], start = 2022): YearStat[] =>
  values.map((passing, i) => ({ year: start + i, passing, average: null, places: 40, paidPlaces: null, tuition: null }))

const groups: ExamGroup[] = [
  { subjects: ['rus'], min: { rus: 40 } },
  { subjects: ['math'], min: { math: 39 } },
  { subjects: ['phys', 'inf'], min: { phys: 41, inf: 46 } },
]

describe('normalCdf', () => {
  it('is 0.5 at zero and symmetric', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 5)
    expect(normalCdf(1) + normalCdf(-1)).toBeCloseTo(1, 5)
  })
})

describe('studentSum', () => {
  it('uses the best subject in an "any one of" group', () => {
    const r = studentSum(groups, { rus: 80, math: 70, phys: 60, inf: 75 })
    expect(r).toEqual({ sum: 225 })
  })
  it('adds achievement points capped at 10', () => {
    expect(studentSum(groups, { rus: 80, math: 70, inf: 75 }, 4)).toEqual({ sum: 229 })
    expect(studentSum(groups, { rus: 80, math: 70, inf: 75 }, 25)).toEqual({ sum: 235 })
  })
  it('reports a missing group', () => {
    expect(studentSum(groups, { rus: 80, math: 70 })).toEqual({ missing: 'phys' })
  })
})

describe('forecastPassing', () => {
  it('weights newer years more than a plain average', () => {
    const { forecast } = forecastPassing(history([200, 210, 220]))
    expect(forecast).toBeGreaterThan(210)
    expect(forecast).toBeGreaterThan(205)
    expect(forecast).toBeLessThan(220)
  })
  it('uses at most the last five years', () => {
    const { years } = forecastPassing(history([1, 2, 3, 4, 5, 6, 7]))
    expect(years).toBe(5)
  })
})

describe('estimateChance', () => {
  const scores = { rus: 82, math: 74, inf: 78 }

  it('uses average when passing is absent and labels the estimate', () => {
    const rows = history([200, 210]).map((row) => ({ ...row, passing: null, average: row.passing }))
    expect(estimateChance({ groups, history: rows }, { rus: 82, math: 74, inf: 78 }, 0)).toMatchObject({ estimatedFromAverage: true })
  })
  it('skips years without passing or average', () => {
    const rows = history([200]).map((row) => ({ ...row, passing: null, average: null }))
    expect(estimateChance({ groups, history: rows }, { rus: 82, math: 74, inf: 78 }, 0)).toEqual({ kind: 'no-data' })
  })

  it('gives 50 per cent when the score equals the forecast', () => {
    const h = history([200, 200, 200])
    const c = estimateChance({ groups: [{ subjects: ['rus'] }], history: h }, { rus: 200 }, 0)
    expect(c).toMatchObject({ kind: 'medium', percent: 50 })
  })

  it('never uses a spread below 15 points for exam sums', () => {
    const c = estimateChance({ groups, history: history([200, 200, 200]) }, scores, 0)
    expect(c.kind).toBe('high')
    expect('sigma' in c && c.sigma).toBe(15)
  })

  it('matches the design example: 234 against 221..239 is a medium chance near 45-50%', () => {
    const c = estimateChance({ groups, history: history([221, 228, 232, 236, 239]) }, scores, 0)
    expect(c.kind).toBe('medium')
    expect('percent' in c && c.percent).toBeGreaterThanOrEqual(40)
    expect('percent' in c && c.percent).toBeLessThanOrEqual(55)
  })

  it('categorises high, medium and low with the 75 / 40 thresholds', () => {
    const h = history([200, 200, 200])
    const g: ExamGroup[] = [{ subjects: ['rus'] }]
    expect(estimateChance({ groups: g, history: h }, { rus: 212 }, 0).kind).toBe('high')
    expect(estimateChance({ groups: g, history: h }, { rus: 200 }, 0).kind).toBe('medium')
    expect(estimateChance({ groups: g, history: h }, { rus: 190 }, 0).kind).toBe('low')
  })

  it('refuses a chance below a subject minimum', () => {
    const c = estimateChance({ groups, history: history([200, 210]) }, { rus: 82, math: 30, inf: 78 }, 0)
    expect(c).toEqual({ kind: 'below-minimum', subject: 'math' })
  })

  it('does not apply a minimum to an unknown score', () => {
    const c = estimateChance({ groups, history: history([200, 210]) }, { rus: 82, math: 74 }, 0)
    expect(c).toEqual({ kind: 'missing-score', subject: 'phys' })
  })

  it('shows only a comparison with last year for a single year of history', () => {
    const c = estimateChance({ groups, history: history([220], 2026) }, scores, 0)
    expect(c).toEqual({ kind: 'few-data', lastPassing: 220, lastYear: 2026, above: true })
  })

  it('has no chance without history', () => {
    expect(estimateChance({ groups, history: [] }, scores, 0)).toEqual({ kind: 'no-data' })
  })

  it('uses the certificate average for programmes without exams', () => {
    const h = history([4.2, 4.3, 4.4])
    const c = estimateChance({ groups: [], history: h }, {}, 0, 4.6)
    expect(c.kind).toBe('high')
    expect('sigma' in c && c.sigma).toBeCloseTo(0.3, 5)
    expect(estimateChance({ groups: [], history: h }, {}, 0)).toMatchObject({ kind: 'missing-score' })
  })

  it('is deterministic', () => {
    const args = [{ groups, history: history([221, 228, 232, 236, 239]) }, scores, 0] as const
    expect(estimateChance(...args)).toEqual(estimateChance(...args))
  })
})

describe('yearsWouldPass', () => {
  it('splits years by the student sum', () => {
    expect(yearsWouldPass(history([221, 228, 232, 236, 239]), 234)).toEqual({
      passed: [2022, 2023, 2024],
      failed: [2025, 2026],
    })
  })
})
