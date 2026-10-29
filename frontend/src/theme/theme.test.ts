import { describe, expect, it, vi } from 'vitest'
import { applyTheme, readTheme, saveTheme, THEME_KEY } from './theme'

describe('theme', () => {
  it('defaults to the system theme', () => expect(readTheme()).toBe('system'))

  it('applies and clears the data-theme attribute', () => {
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    applyTheme('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('remembers an override and forgets it for the system theme', () => {
    saveTheme('light')
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
    expect(readTheme()).toBe('light')
    saveTheme('system')
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveTheme('dark')).not.toThrow()
    vi.restoreAllMocks()
  })
})
