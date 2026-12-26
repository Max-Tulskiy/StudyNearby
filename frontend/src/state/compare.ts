import { createStore, useStore } from './createStore'

export const MAX_COMPARE = 3

/** Compare list of programme ids, kept only in the browser. */
export const compareStore = createStore<string[]>('postupay.compare', [])
export const useCompare = () => useStore(compareStore)

export type AddResult = 'added' | 'full' | 'exists'

function changeCompare(id: string, toggle: false): AddResult
function changeCompare(id: string, toggle: true): AddResult | 'removed'
function changeCompare(id: string, toggle: boolean): AddResult | 'removed' {
  let result: AddResult | 'removed' = 'added'
  compareStore.set((ids) => {
    if (ids.includes(id)) {
      result = toggle ? 'removed' : 'exists'
      return toggle ? ids.filter((x) => x !== id) : ids
    }
    if (ids.length >= MAX_COMPARE) {
      result = 'full'
      return ids
    }
    return [...ids, id]
  })
  return result
}

export function addToCompare(id: string): AddResult {
  return changeCompare(id, false)
}

export function removeFromCompare(id: string) {
  compareStore.set((ids) => ids.filter((x) => x !== id))
}

export function toggleCompare(id: string): AddResult | 'removed' {
  return changeCompare(id, true)
}
