import type { City, Region } from '../data/types'

export type Tier = 0 | 1 | 2 | 3

/**
 * Proximity tier between the user's region and an institution's region:
 * 0 same region, 1 bordering, 2 designated hub, 3 everything else.
 * The lowest applicable tier wins.
 */
export function proximityTier(
  userRegion: string | undefined,
  institutionRegion: string,
  regions: Map<string, Region>,
): Tier {
  if (!userRegion) return 3
  if (userRegion === institutionRegion) return 0
  const user = regions.get(userRegion)
  if (!user) return 3
  if (user.neighbors.includes(institutionRegion)) return 1
  if (user.hubs.includes(institutionRegion)) return 2
  return 3
}

/** Great-circle distance in km, or undefined if a point is missing. */
export function distanceKm(a?: Pick<City, 'lat' | 'lon'>, b?: Pick<City, 'lat' | 'lon'>): number | undefined {
  if (!a || !b) return undefined
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export const tierLabel: Record<Tier, string> = {
  0: 'в твоём регионе',
  1: 'в соседнем регионе',
  2: 'рядом',
  3: 'в другом регионе',
}
