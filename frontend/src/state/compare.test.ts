import { beforeEach, describe, expect, it } from 'vitest'
import { addToCompare, compareStore, MAX_COMPARE, removeFromCompare, toggleCompare } from './compare'

beforeEach(() => compareStore.reset())

describe('compare list', () => {
  it('holds at most three items', () => {
    expect(addToCompare('a')).toBe('added')
    expect(addToCompare('b')).toBe('added')
    expect(addToCompare('c')).toBe('added')
    expect(addToCompare('d')).toBe('full')
    expect(compareStore.get()).toHaveLength(MAX_COMPARE)
  })
  it('does not add the same item twice', () => {
    addToCompare('a')
    expect(addToCompare('a')).toBe('exists')
  })
  it('removes and toggles', () => {
    addToCompare('a')
    removeFromCompare('a')
    expect(compareStore.get()).toEqual([])
    expect(toggleCompare('a')).toBe('added')
    expect(toggleCompare('a')).toBe('removed')
  })
  it('is persisted only in the browser storage', () => {
    addToCompare('x')
    expect(JSON.parse(localStorage.getItem('postupay.compare')!).data).toEqual(['x'])
  })
  it('does not bring back a deleted list when adding a programme before the storage event', () => {
    addToCompare('old')
    localStorage.removeItem('postupay.compare')
    expect(addToCompare('new')).toBe('added')
    expect(compareStore.get()).toEqual(['new'])
  })
})
