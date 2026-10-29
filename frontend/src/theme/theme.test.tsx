import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ThemeSwitcher } from './ThemeSwitcher'
import { applyTheme, readTheme, saveTheme, THEME_KEY } from './theme'

describe('theme storage', () => {
  it('defaults to the system theme', () => {
    expect(readTheme()).toBe('system')
  })

  it('applies and clears the data-theme attribute', () => {
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    applyTheme('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveTheme('light')).not.toThrow()
    vi.restoreAllMocks()
  })
})

describe('ThemeSwitcher', () => {
  it('applies the light theme immediately and remembers it', async () => {
    render(<ThemeSwitcher />)
    await userEvent.click(screen.getByRole('button', { name: 'Светлая' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
    expect(readTheme()).toBe('light')
  })

  it('returns to the system theme and forgets the override', async () => {
    saveTheme('dark')
    render(<ThemeSwitcher />)
    expect(screen.getByRole('button', { name: 'Тёмная' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Как в системе' }))
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
  })
})
