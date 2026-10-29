import { afterEach, describe, expect, it, vi } from 'vitest'
import { createStore } from './createStore'

afterEach(() => vi.restoreAllMocks())

describe('createStore', () => {
  it('persists to localStorage and restores', () => {
    const a = createStore('k1', { n: 1 })
    a.set({ n: 2 })
    expect(JSON.parse(localStorage.getItem('k1')!).data).toEqual({ n: 2 })
    expect(createStore('k1', { n: 1 }).get()).toEqual({ n: 2 })
  })

  it('ignores stored data of another version', () => {
    localStorage.setItem('k2', JSON.stringify({ v: 1, data: { n: 9 } }))
    expect(createStore('k2', { n: 1 }, 2).get()).toEqual({ n: 1 })
  })

  it('falls back to the initial value on corrupt data', () => {
    localStorage.setItem('k3', '{broken')
    expect(createStore('k3', { n: 1 }).get()).toEqual({ n: 1 })
  })

  it('keeps working in memory when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const s = createStore('k4', { n: 1 })
    expect(() => s.set({ n: 5 })).not.toThrow()
    expect(s.get()).toEqual({ n: 5 })
  })

  it('notifies subscribers and resets', () => {
    const s = createStore('k5', 0)
    const seen: number[] = []
    const off = s.subscribe(() => seen.push(s.get()))
    s.set(3)
    s.reset()
    off()
    s.set(7)
    expect(seen).toEqual([3, 0])
    expect(localStorage.getItem('k5')).toContain('7')
  })
})
