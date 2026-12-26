import { useSyncExternalStore } from 'react'

export type Store<T> = {
  get: () => T
  set: (next: T | ((prev: T) => T)) => void
  reset: () => boolean
  subscribe: (listener: () => void) => () => void
}

/**
 * A tiny store persisted in localStorage. Data never leaves the browser.
 * Storage can be blocked (private windows), so every access is guarded and
 * the store keeps working in memory.
 */
export function createStore<T>(key: string, initial: T, version = 1, restore?: (data: unknown) => T): Store<T> {
  const listeners = new Set<() => void>()
  let current = initial
  let stored: string | null | undefined

  function refresh() {
    try {
      const raw = localStorage.getItem(key)
      if (raw === stored) return
      stored = raw
      current = initial
      if (!raw) return
      const parsed = JSON.parse(raw) as { v: number; data: T }
      if (parsed.v === version && parsed.data !== undefined) current = restore ? restore(parsed.data) : parsed.data
    } catch {
      // Storage may be blocked or the saved value may be corrupt.
    }
  }

  refresh()

  function persist() {
    try {
      const raw = JSON.stringify({ v: version, data: current })
      localStorage.setItem(key, raw)
      stored = raw
    } catch {
      // keep working in memory
    }
  }

  function emit() {
    for (const listener of listeners) listener()
  }

  function sync() {
    const previous = current
    refresh()
    if (!Object.is(current, previous)) emit()
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.storageArea === localStorage && (event.key === key || event.key === null)) sync()
    })
    window.addEventListener('pageshow', sync)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') sync()
    })
  }

  return {
    get: () => current,
    set(next) {
      // A write can happen before another tab's storage event arrives.
      refresh()
      const value = typeof next === 'function' ? (next as (prev: T) => T)(current) : next
      if (!Object.is(value, current)) {
        current = value
        persist()
      }
      emit()
    },
    reset() {
      try {
        localStorage.removeItem(key)
      } catch {
        return false
      }
      stored = null
      current = initial
      emit()
      return true
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}
