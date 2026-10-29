import { describe, expect, it } from 'vitest'
import type { Region } from '../data/types'
import { distanceKm, proximityTier } from './geo'

const regions = new Map<string, Region>([
  ['KLU', { code: 'KLU', name: 'Калужская', neighbors: ['TUL', 'MOS'], hubs: ['MOW', 'MOS'] }],
  ['TUL', { code: 'TUL', name: 'Тульская', neighbors: ['KLU'], hubs: [] }],
])

describe('proximityTier', () => {
  it('is 0 for the same region', () => expect(proximityTier('KLU', 'KLU', regions)).toBe(0))
  it('is 1 for a bordering region', () => expect(proximityTier('KLU', 'TUL', regions)).toBe(1))
  it('is 2 for a hub that does not border', () => expect(proximityTier('KLU', 'MOW', regions)).toBe(2))
  it('takes the lowest tier when several rules apply', () => expect(proximityTier('KLU', 'MOS', regions)).toBe(1))
  it('is 3 for a far region and when the region is unknown', () => {
    expect(proximityTier('KLU', 'TA', regions)).toBe(3)
    expect(proximityTier(undefined, 'KLU', regions)).toBe(3)
  })
})

describe('distanceKm', () => {
  it('is close to the real Kaluga - Obninsk distance', () => {
    const d = distanceKm({ lat: 54.5293, lon: 36.2754 }, { lat: 55.0968, lon: 36.6101 })
    expect(d).toBeGreaterThan(60)
    expect(d).toBeLessThan(70)
  })
  it('is unknown, not zero, when a point is missing', () => {
    expect(distanceKm({ lat: 1, lon: 1 }, undefined)).toBeUndefined()
  })
})
