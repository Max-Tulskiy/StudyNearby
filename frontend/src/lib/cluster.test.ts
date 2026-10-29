import { describe, expect, it } from 'vitest'
import { cluster } from './cluster'

describe('cluster', () => {
  it('keeps distant points apart', () => {
    const r = cluster([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 200, y: 0 }], 50)
    expect(r).toHaveLength(2)
  })
  it('merges close points and counts them', () => {
    const r = cluster([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 10, y: 10 }, { id: 'c', x: 300, y: 0 }], 50)
    expect(r.map((c) => c.ids.length).sort()).toEqual([1, 2])
  })
  it('splits again when the radius shrinks (zooming in)', () => {
    const pts = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 30, y: 0 }]
    expect(cluster(pts, 56)).toHaveLength(1)
    expect(cluster(pts, 10)).toHaveLength(2)
  })
})
