import { describe, expect, it } from 'vitest'
import { fitView, toPixel } from './mercator'

describe('toPixel', () => {
  it('puts the null point in the middle of the world', () => {
    expect(toPixel({ lat: 0, lon: 0 }, 0)).toEqual({ x: 128, y: 128 })
  })

  it('doubles the distance with every zoom level', () => {
    const a = toPixel({ lat: 54.5, lon: 36.3 }, 8)
    const b = toPixel({ lat: 54.5, lon: 36.3 }, 9)
    expect(b.x).toBeCloseTo(a.x * 2)
    expect(b.y).toBeCloseTo(a.y * 2)
  })

  it('grows to the south and to the east', () => {
    const moscow = toPixel({ lat: 55.75, lon: 37.62 }, 10)
    const kaluga = toPixel({ lat: 54.53, lon: 36.27 }, 10)
    expect(kaluga.y).toBeGreaterThan(moscow.y)
    expect(kaluga.x).toBeLessThan(moscow.x)
  })
})

describe('fitView', () => {
  const kaluga = { lat: 54.53, lon: 36.27 }
  const obninsk = { lat: 55.1, lon: 36.61 }

  it('centres between the points and fits them', () => {
    const view = fitView([kaluga, obninsk], 400, 600, 40, 15)
    expect(view.center[0]).toBeCloseTo(36.44)
    expect(view.center[1]).toBeCloseTo(54.815)
    const a = toPixel(obninsk, view.zoom)
    const b = toPixel(kaluga, view.zoom)
    expect(Math.abs(b.y - a.y)).toBeLessThanOrEqual(520)
    const tighter = fitView([kaluga, obninsk], 400, 600, 40, view.zoom + 1)
    expect(tighter.zoom).toBe(view.zoom) // one level closer no longer fits
  })

  it('never zooms in past the limit for one point', () => {
    expect(fitView([kaluga], 400, 600, 40, 15)).toEqual({ center: [36.27, 54.53], zoom: 15 })
  })

  it('zooms out to the whole country for points far apart', () => {
    const view = fitView([kaluga, { lat: 43.1, lon: 131.9 }], 400, 600, 40, 15)
    expect(view.zoom).toBeLessThanOrEqual(3)
  })
})
