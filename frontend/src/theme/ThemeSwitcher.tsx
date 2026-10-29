import { useState } from 'react'
import { applyTheme, readTheme, saveTheme, type Theme } from './theme'

const options: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Как в системе' },
  { value: 'light', label: 'Светлая' },
  { value: 'dark', label: 'Тёмная' },
]

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>(readTheme)

  function choose(next: Theme) {
    setTheme(next)
    applyTheme(next)
    saveTheme(next)
  }

  return (
    <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
      <legend className="sr-only">Тема оформления</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={theme === option.value}
          onClick={() => choose(option.value)}
          className="min-h-11 min-w-11 cursor-pointer rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-contrast"
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
