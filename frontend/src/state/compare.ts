import { createStore, useStore } from './createStore'

export const MAX_COMPARE = 3

/** Compare list of programme ids, kept only in the browser. */
export const compareStore = createStore<string[]>('postupay.compare', [])
export const useCompare = () => useStore(compareStore)

export type AddResult = 'added' | 'full' | 'exists'

export function addToCompare(id: string): AddResult {
  const current = compareStore.get()
  if (current.includes(id)) return 'exists'
  if (current.length >= MAX_COMPARE) return 'full'
  compareStore.set([...current, id])
  return 'added'
}

export function removeFromCompare(id: string) {
  compareStore.set((ids) => ids.filter((x) => x !== id))
}

export function toggleCompare(id: string): AddResult | 'removed' {
  if (compareStore.get().includes(id)) {
    removeFromCompare(id)
    return 'removed'
  }
  return addToCompare(id)
}
