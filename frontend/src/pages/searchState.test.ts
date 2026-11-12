import { describe, expect, it } from 'vitest'
import { QUERY_MAX_LENGTH, readState } from './Search'

describe('search state from the address', () => {
  it('keeps a normal query', () => {
    expect(readState(new URLSearchParams('q=калуга информатика'), false).q).toBe('калуга информатика')
  })

  it('cuts a query from a long link to what the API accepts', () => {
    const state = readState(new URLSearchParams({ q: 'а'.repeat(500) }), false)
    expect(state.q).toHaveLength(QUERY_MAX_LENGTH)
  })
})
