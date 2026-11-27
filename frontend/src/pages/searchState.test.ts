import { describe, expect, it } from 'vitest'
import { activeCount, QUERY_MAX_LENGTH, readState, writeState } from './Search'

describe('search state from the address', () => {
  it('keeps a normal query', () => {
    expect(readState(new URLSearchParams('q=калуга информатика'), false).q).toBe('калуга информатика')
  })

  it('ignores the removed dorm filter in an old link', () => {
    const state = readState(new URLSearchParams('dorm=1&budget=1'), false)
    expect(activeCount(state)).toBe(1)
    expect(writeState(state, false).toString()).toBe('budget=1')
  })

  it('cuts a query from a long link to what the API accepts', () => {
    const state = readState(new URLSearchParams({ q: 'а'.repeat(500) }), false)
    expect(state.q).toHaveLength(QUERY_MAX_LENGTH)
  })
})
