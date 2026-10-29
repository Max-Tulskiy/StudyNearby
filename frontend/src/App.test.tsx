import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('navigation', () => {
  it('has the five primary destinations in Russian', () => {
    renderAt('/')
    const nav = screen.getByRole('navigation', { name: 'Основная навигация' })
    const labels = Array.from(nav.querySelectorAll('a')).map((a) => a.textContent)
    expect(labels).toEqual(['Подбор', 'Каталог', 'Карта', 'Сравнение', 'Профиль'])
  })

  it('marks the current destination', () => {
    renderAt('/catalog')
    expect(screen.getByRole('link', { name: 'Каталог' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Подбор' })).not.toHaveAttribute('aria-current')
  })

  it('shows the home headline', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('рядом с домом')
  })
})
