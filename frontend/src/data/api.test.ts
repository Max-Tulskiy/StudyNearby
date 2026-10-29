import { describe, expect, it } from 'vitest'
import { cityStats, institutionViews, nearestCity, recommend, searchCities } from './api'
import { emptyProfile, type Profile } from '../state/profile'

const base: Profile = { ...emptyProfile, cityId: 'kaluga', status: 'g11', level: 'university', relocate: 'near' }
const withExams = (exams: Profile['exams'], extra: Partial<Profile> = {}): Profile => ({ ...base, exams, ...extra })
const exams = (...s: [Profile['exams'][number]['subject'], number][]): Profile['exams'] =>
  s.map(([subject, score]) => ({ subject, kind: 'planned', score }))

describe('city search', () => {
  it('finds a city with a typo', () => expect(searchCities('Калга')[0]?.name).toBe('Калуга'))
  it('ignores case, ё and the "г." prefix', () => {
    expect(searchCities('г. орел')[0]?.name).toBe('Орёл')
    expect(searchCities('КАЛУГА')[0]?.name).toBe('Калуга')
  })
  it('lists several matches for a short prefix', () => {
    const names = searchCities('Ка').map((c) => c.name)
    expect(names).toContain('Калуга')
    expect(names).toContain('Казань')
  })
  it('returns nothing for an unknown name', () => expect(searchCities('Зюзюкино')).toEqual([]))
  it('finds the nearest city to coordinates', () => expect(nearestCity(55.09, 36.6)?.name).toBe('Обнинск'))
})

describe('institution ordering', () => {
  it('puts own region before neighbours before the rest', () => {
    const tiers = institutionViews(base, { scope: 'all' }).map((v) => v.tier)
    expect([...tiers].sort()).toEqual(tiers)
    expect(tiers[0]).toBe(0)
  })
  it('keeps only own region for the narrow scope', () => {
    const v = institutionViews(base, { scope: 'own' })
    expect(v.length).toBeGreaterThan(0)
    expect(v.every((x) => x.tier === 0)).toBe(true)
  })
  it('treats Moscow as a nearby hub for Kaluga', () => {
    const v = institutionViews(base, { scope: 'near' })
    expect(v.some((x) => x.region.code === 'RU-MOW')).toBe(true)
    expect(v.some((x) => x.region.code === 'RU-TA')).toBe(false)
  })
  it('orders alphabetically-by-completeness without any location', () => {
    const v = institutionViews({ ...emptyProfile }, { scope: 'all' })
    expect(v.every((x) => x.tier === 3)).toBe(true)
  })
  it('finds a profession and tolerates a typo', () => {
    expect(institutionViews(base, { scope: 'all', query: 'программист' }).length).toBeGreaterThan(0)
    expect(institutionViews(base, { scope: 'all', query: 'Бауман Калуга' }).map((v) => v.institution.id)).toContain('bmstu-kaluga')
  })
  it('returns nothing for an unknown profession', () => {
    expect(institutionViews(base, { scope: 'all', query: 'ветеринар' })).toEqual([])
  })
})

describe('recommendation', () => {
  it('accepts an alternative subject in an "or" group', () => {
    const { items } = recommend(withExams(exams(['rus', 82], ['math', 74], ['inf', 78])))
    expect(items.some((i) => i.program.id === 'bmstu-k-ivt')).toBe(true)
  })
  it('drops programmes whose exam group is not covered', () => {
    const { items } = recommend(withExams(exams(['rus', 82], ['math', 74])))
    expect(items.every((i) => i.program.id !== 'bmstu-k-ivt')).toBe(true)
  })
  it('offers only programmes after grade 9 to a ninth-grader', () => {
    const { items } = recommend({ ...base, status: 'g9', level: 'unknown', exams: [] })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((i) => i.program.baseGrade === 9)).toBe(true)
  })
  it('keeps colleges out when the student wants a university', () => {
    const { items } = recommend(withExams(exams(['rus', 80], ['math', 70], ['inf', 70])))
    expect(items.every((i) => i.program.level !== 'spo')).toBe(true)
  })
  it('limits results to the chosen relocation scope', () => {
    const { items } = recommend(withExams(exams(['rus', 80], ['math', 70], ['inf', 70]), { relocate: 'region' }))
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((i) => i.tier === 0)).toBe(true)
  })
  it('respects "only budget" and "dormitory needed"', () => {
    const noBudget = recommend(withExams(exams(['rus', 80], ['math', 70], ['inf', 70]), { relocate: 'all', priorities: { budgetOnly: true, dorm: true, form: 'any' } }))
    expect(noBudget.items.every((i) => i.budgetPlaces > 0 && i.institution.dorm)).toBe(true)
  })
  it('works without any scores and gives no chance', () => {
    const { items, eligibilityApplied } = recommend({ ...base })
    expect(eligibilityApplied).toBe(false)
    expect(items.every((i) => i.chance === undefined)).toBe(true)
  })
  it('sorts by chance first, then proximity', () => {
    const { items } = recommend(withExams(exams(['rus', 95], ['math', 90], ['inf', 95]), { relocate: 'all' }), 'chance')
    expect(items[0].chance?.kind).toBe('high')
  })
  it('can sort by proximity first', () => {
    const { items } = recommend(withExams(exams(['rus', 95], ['math', 90], ['inf', 95]), { relocate: 'all' }), 'proximity')
    const tiers = items.map((i) => i.tier)
    expect([...tiers].sort()).toEqual(tiers)
  })
  it('does not store anything while computing', () => {
    recommend(withExams(exams(['rus', 80])))
    expect(localStorage.length).toBe(0)
  })
})

describe('city statistics', () => {
  it('counts institutions in the city, region and nearby', () => {
    const s = cityStats('kaluga')
    expect(s.inCity).toBeGreaterThan(0)
    expect(s.inRegion).toBeGreaterThanOrEqual(s.inCity)
    expect(s.inNear).toBeGreaterThan(0)
  })
})
