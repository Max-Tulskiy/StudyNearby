import { useSyncExternalStore } from 'react'

export type Store<T> = {
  get: () => T
  set: (next: T | ((prev: T) => T)) => void
  reset: () => void
  subscribe: (listener: () => void) => () => void
}

/**
 * A tiny store persisted in localStorage. Data never leaves the browser.
 * Storage can be blocked (private windows), so every access is guarded and
 * the store keeps working in memory.
 */
export function createStore<T>(key: string, initial: T, version = 1): Store<T> {
  const listeners = new Set<() => void>()

  function load(): T {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return initial
      const parsed = JSON.parse(raw) as { v: number; data: T }
      return parsed.v === version ? parsed.data : initial
    } catch {
      return initial
    }
  }

  let current = load()

  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify({ v: version, data: current }))
    } catch {
      // keep working in memory
    }
  }

  function emit() {
    for (const listener of listeners) listener()
  }

  return {
    get: () => current,
    set(next) {
      current = typeof next === 'function' ? (next as (prev: T) => T)(current) : next
      persist()
      emit()
    },
    reset() {
      current = initial
      try {
        localStorage.removeItem(key)
      } catch {
        // ignore
      }
      emit()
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
