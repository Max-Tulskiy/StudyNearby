import { describe, expect, it } from 'vitest'
import { institutionsWord, isStale, num, programsWord } from './format'

describe('format', () => {
  it('uses a decimal comma', () => expect(num(4.6)).toBe('4,6'))
  it('declines programme words', () => {
    expect(programsWord(1)).toBe('1 программа')
    expect(programsWord(3)).toBe('3 программы')
    expect(programsWord(18)).toBe('18 программ')
    expect(programsWord(62)).toBe('62 программы')
    expect(programsWord(11)).toBe('11 программ')
  })
  it('declines institution words', () => expect(institutionsWord(23)).toBe('23 заведения'))
  it('marks data older than twelve months as stale', () => {
    const now = new Date('2026-10-29T00:00:00')
    expect(isStale('2025-10-28', now)).toBe(true)
    expect(isStale('2025-10-30', now)).toBe(false)
  })
})
