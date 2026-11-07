import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ChanceBadge, chanceNote } from './ChanceBadge'

describe('chance badge', () => {
  const estimated = { kind: 'high', percent: 80, forecast: 230, sigma: 15, estimatedFromAverage: true } as const

  it('keeps the badge to one short label', () => {
    render(<ChanceBadge chance={estimated} />)
    expect(screen.getByText('Высокий шанс')).toBeInTheDocument()
    expect(screen.queryByText(/среднему баллу/)).toBeNull()
  })

  it('says under the badge that the estimate uses the average score', () => {
    expect(chanceNote(estimated)).toMatch(/среднему баллу поступивших/)
    expect(chanceNote({ ...estimated, estimatedFromAverage: undefined })).toBeUndefined()
  })
})
