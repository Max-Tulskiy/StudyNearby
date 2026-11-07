import { beforeEach, describe, expect, it } from 'vitest'
import { apiFixture } from '../test/fixtures/api'
import { emptyProfile } from '../state/profile'
import { fetchCity, getCity, institutionViews, loadReference, nearestCity, recommend, searchCities } from './api'

beforeEach(async () => { await loadReference() })
describe('HTTP catalog', () => {
  it('searches cities and caches them', async () => {
    expect((await searchCities('Калуга'))[0]?.name).toBe('Калуга')
    const city = await fetchCity('1')
    expect(getCity('1')).toEqual(city)
    expect((await nearestCity(55.09, 36.6)).name).toBe('Обнинск')
  })
  it('maps institution filters to the API', async () => {
    const result = await institutionViews({ ...emptyProfile, cityId: '1' }, { scope: 'own', types: ['university'], regionCode: 'RU-KLU' })
    expect(result.items.length).toBeGreaterThan(0)
    expect(result.items.every((x) => x.city.regionCode === 'RU-KLU')).toBe(true)
  })
  it('loads recommendations and computes chance locally', async () => {
    const result = await recommend({ ...emptyProfile, cityId: '1', exams: [{ subject: 'rus', kind: 'taken', score: 82 }] })
    expect(result.items.length).toBeGreaterThan(0)
  })
  it('has a not-found response', () => expect(apiFixture('/api/programs/no-such-id').status).toBe(404))
})
