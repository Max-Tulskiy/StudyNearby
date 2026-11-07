/** Web Mercator, as used by web maps: 256-pixel tiles, the world is 256 * 2^zoom pixels wide. */

export type Point = { lat: number; lon: number }
export type View = { center: [number, number]; zoom: number } // center is [lon, lat]

const TILE = 256
const MAX_LAT = 85.05112878

/** World pixel coordinates of a point at a zoom level. */
export function toPixel(p: Point, zoom: number): { x: number; y: number } {
  const size = TILE * 2 ** zoom
  const lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, p.lat))
  const s = Math.sin((lat * Math.PI) / 180)
  return {
    x: ((p.lon + 180) / 360) * size,
    y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size,
  }
}

/**
 * The centre and the largest whole zoom (at most `maxZoom`) at which every point fits into a
 * `width` x `height` box with `padding` pixels on each side.
 */
export function fitView(points: Point[], width: number, height: number, padding: number, maxZoom: number): View {
  const lats = points.map((p) => p.lat)
  const lons = points.map((p) => p.lon)
  const south = Math.min(...lats)
  const north = Math.max(...lats)
  const west = Math.min(...lons)
  const east = Math.max(...lons)
  const w = Math.max(1, width - 2 * padding)
  const h = Math.max(1, height - 2 * padding)
  let zoom = maxZoom
  while (zoom > 0) {
    const a = toPixel({ lat: north, lon: west }, zoom)
    const b = toPixel({ lat: south, lon: east }, zoom)
    if (b.x - a.x <= w && b.y - a.y <= h) break
    zoom -= 1
  }
  return { center: [(west + east) / 2, (south + north) / 2], zoom }
}
