import { describe, expect, it } from 'vitest'
import { emptyProfile, migrateProfile } from './profile'

describe('stored profile migration', () => {
  it('clears an old demo city slug and asks for a new city', () => {
    expect(migrateProfile({ ...emptyProfile, cityId: 'kaluga', cityConfirmed: true, regionCode: 'RU-KLU' })).toMatchObject({ cityId: undefined, cityConfirmed: false, regionCode: undefined })
  })
  it('keeps numeric database ids', () => {
    const profile = { ...emptyProfile, cityId: '123' }
    expect(migrateProfile(profile)).toEqual(profile)
  })
  it('fills fields an older profile lacks', () => {
    const old = { cityId: '123', cityConfirmed: true } as unknown as Parameters<typeof migrateProfile>[0]
    expect(migrateProfile(old)).toMatchObject({ cityId: '123', exams: [], spheres: [], priorities: emptyProfile.priorities })
  })
})
