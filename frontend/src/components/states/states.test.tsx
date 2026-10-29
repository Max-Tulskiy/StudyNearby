import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EmptyState, ErrorState, LoadingState } from '.'

afterEach(() => vi.restoreAllMocks())

describe('LoadingState', () => {
  it('announces loading and shows skeleton blocks', () => {
    const { container } = render(<LoadingState rows={2} />)
    expect(screen.getByRole('status')).toHaveTextContent('Загрузка')
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2)
  })
})

describe('EmptyState', () => {
  it('shows the message and its next-step action', () => {
    render(
      <EmptyState
        title="Ничего не найдено"
        description="Попробуй расширить поиск."
        action={<button type="button">Расширить</button>}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Ничего не найдено' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Расширить' })).toBeInTheDocument()
  })
})

describe('ErrorState', () => {
  it('offers a retry action', async () => {
    const onRetry = vi.fn()
    render(<ErrorState onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось загрузить данные')
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('explains a missing connection', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    render(<ErrorState onRetry={() => {}} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Нет соединения с интернетом')
  })
})
