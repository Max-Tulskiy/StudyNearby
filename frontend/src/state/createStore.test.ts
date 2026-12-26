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

  it('follows local storage updates, removals and clear', () => {
    const key = 'shared'
    const s = createStore(key, { n: 0 })
    const seen: number[] = []
    const off = s.subscribe(() => seen.push(s.get().n))
    const changed = (changedKey: string | null, newValue: string | null) => {
      window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, key: changedKey, newValue }))
    }
    const raw = JSON.stringify({ v: 1, data: { n: 2 } })

    sessionStorage.setItem(key, raw)
    window.dispatchEvent(new StorageEvent('storage', { storageArea: sessionStorage, key, newValue: raw }))
    sessionStorage.removeItem(key)
    localStorage.setItem(key, raw)
    changed(key, raw)
    localStorage.removeItem(key)
    changed(key, null)
    localStorage.setItem(key, raw)
    changed(key, raw)
    localStorage.clear()
    changed(null, null)
    off()

    expect(seen).toEqual([2, 0, 2, 0])
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('refreshes a resumed page and bases writes on storage before events arrive', () => {
    const key = 'background'
    const s = createStore(key, { n: 0, step: 0 })
    s.set({ n: 80, step: 1 })
    localStorage.removeItem(key)
    window.dispatchEvent(new Event('pageshow'))
    expect(s.get()).toEqual({ n: 0, step: 0 })

    s.set({ n: 90, step: 2 })
    localStorage.clear()
    s.set((current) => ({ ...current, step: 1 }))
    expect(s.get()).toEqual({ n: 0, step: 1 })
    expect(JSON.parse(localStorage.getItem(key)!).data).toEqual({ n: 0, step: 1 })

    // An older event can arrive after a newer write.
    window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, key: null }))
    expect(s.get()).toEqual({ n: 0, step: 1 })
  })

  it('refreshes when a background tab becomes visible', () => {
    const key = 'hidden'
    const s = createStore(key, 0)
    s.set(3)
    localStorage.removeItem(key)
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(s.get()).toBe(0)
  })

  it('reports a failed reset and keeps the data available for a retry', () => {
    const key = 'blocked'
    const s = createStore(key, 0)
    s.set(3)
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(s.reset()).toBe(false)
    expect(s.get()).toBe(3)
    expect(localStorage.getItem(key)).not.toBeNull()
    remove.mockRestore()
    expect(s.reset()).toBe(true)
    expect(s.get()).toBe(0)
    expect(localStorage.getItem(key)).toBeNull()
  })
})
