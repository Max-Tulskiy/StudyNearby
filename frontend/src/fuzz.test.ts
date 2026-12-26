// Property-based fuzzing of the code that reads untrusted input: the address bar (search links can
// be shared and edited), the profile kept in localStorage (it can be old, edited or corrupted), and
// the chance arithmetic. FUZZ_RUNS sets the depth (the nightly run uses more).
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { forecastPassing, normalCdf } from './lib/chance'
import { QUERY_MAX_LENGTH, readState, writeState } from './pages/Search'
import { emptyProfile, migrateProfile, type Profile } from './state/profile'

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env
const numRuns = Number(env?.FUZZ_RUNS ?? 200)
const scopes = ['own', 'near', 'all']

describe('search state from the address bar', () => {
  it('stays within what the API accepts for any query string', () => {
    const keys = fc.constantFrom('q', 'scope', 'type', 'base', 'region', 'sphere', 'subj', 'budget', 'dorm', 'x')
    const params = fc.array(fc.tuple(keys, fc.string({ unit: 'binary', maxLength: 300 })), { maxLength: 12 })
    fc.assert(fc.property(params, fc.boolean(), (pairs, hasPlace) => {
      const state = readState(new URLSearchParams(pairs), hasPlace)
      expect(state.q.length).toBeLessThanOrEqual(QUERY_MAX_LENGTH)
      expect(scopes).toContain(state.scope)
      expect([undefined, 9, 11]).toContain(state.base)
    }), { numRuns })
  })

  it('survives a round trip through the address', () => {
    const state = fc.record({
      q: fc.string({ maxLength: QUERY_MAX_LENGTH }).filter((q) => q === q.trim() || q === ''),
      scope: fc.constantFrom('own', 'near', 'all') as fc.Arbitrary<'own' | 'near' | 'all'>,
      types: fc.uniqueArray(fc.constantFrom('university', 'branch', 'college', 'technikum', 'unclassified') as fc.Arbitrary<'university'>),
      base: fc.constantFrom(undefined, 9, 11) as fc.Arbitrary<9 | 11 | undefined>,
      region: fc.option(fc.constantFrom('RU-KLU', 'RU-MOW'), { nil: undefined }),
      spheres: fc.uniqueArray(fc.constantFrom('it', 'med', 'law') as fc.Arbitrary<'it'>),
      subjects: fc.uniqueArray(fc.constantFrom('rus', 'math', 'inf') as fc.Arbitrary<'rus'>),
      budget: fc.boolean(),
    })
    fc.assert(fc.property(state, fc.boolean(), (s, hasPlace) => {
      expect(readState(writeState(s, hasPlace), hasPlace)).toEqual(s)
    }), { numRuns })
  })
})

describe('stored profile', () => {
  it('comes out usable from anything localStorage may hold', () => {
    fc.assert(fc.property(fc.jsonValue(), (stored) => {
      const profile = migrateProfile(stored as Profile)
      expect(Array.isArray(profile.exams)).toBe(true)
      expect(Array.isArray(profile.spheres)).toBe(true)
      expect(Array.isArray(profile.achievements)).toBe(true)
      expect(typeof profile.priorities).toBe('object')
      expect(typeof profile.priorities.budgetOnly).toBe('boolean')
      expect(Number.isInteger(profile.step)).toBe(true)
    }), { numRuns })
  })

  it('ignores the removed dorm filter in a stored profile', () => {
    const saved = { ...emptyProfile, priorities: { budgetOnly: true, dorm: true, form: 'full' } }
    expect(migrateProfile(saved).priorities).toEqual({ budgetOnly: true, form: 'full' })
  })

  it('keeps a valid profile as it is', () => {
    expect(migrateProfile({ ...emptyProfile, cityId: '12' })).toEqual({ ...emptyProfile, cityId: '12' })
  })
})

describe('chance arithmetic', () => {
  it('normalCdf is a probability and grows with z', () => {
    fc.assert(fc.property(fc.double({ noNaN: true, min: -50, max: 50 }), fc.double({ noNaN: true, min: 0, max: 10 }), (z, step) => {
      const p = normalCdf(z)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThanOrEqual(1)
      expect(normalCdf(z + step)).toBeGreaterThanOrEqual(p - 1e-7)
    }), { numRuns })
  })

  it('the forecast lies between the lowest and the highest passing score', () => {
    const year = fc.record({
      year: fc.integer({ min: 2015, max: 2030 }),
      passing: fc.integer({ min: 0, max: 400 }),
      average: fc.constant(null),
    })
    fc.assert(fc.property(fc.array(year, { minLength: 1, maxLength: 8 }), (history) => {
      const { forecast, sigma } = forecastPassing(history as never)
      const recent = [...history].sort((a, b) => b.year - a.year).slice(0, 5).map((h) => h.passing)
      expect(forecast).toBeGreaterThanOrEqual(Math.min(...recent) - 1e-9)
      expect(forecast).toBeLessThanOrEqual(Math.max(...recent) + 1e-9)
      expect(sigma).toBeGreaterThanOrEqual(0)
    }), { numRuns })
  })
})
