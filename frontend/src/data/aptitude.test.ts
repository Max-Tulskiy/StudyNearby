import { describe, expect, it } from 'vitest'
import { leaders, questions, score, type Answer } from './aptitude'
import type { AptitudeType } from '../state/profile'

describe('aptitude test', () => {
  it('has between 12 and 20 questions', () => {
    expect(questions.length).toBeGreaterThanOrEqual(12)
    expect(questions.length).toBeLessThanOrEqual(20)
  })

  it('shows every type equally often among the options', () => {
    const count: Record<string, number> = {}
    for (const q of questions) for (const t of [q.a.type, q.b.type]) count[t] = (count[t] ?? 0) + 1
    expect(new Set(Object.values(count)).size).toBe(1)
    expect(Object.keys(count)).toHaveLength(5)
  })

  it('never offers the same activity twice', () => {
    const texts = questions.flatMap((q) => [q.a.text, q.b.text])
    expect(new Set(texts).size).toBe(texts.length)
  })

  it('scores choices and "both" answers', () => {
    const answers: Answer[] = questions.map(() => 'both')
    const s = score(answers)
    expect(new Set(Object.values(s)).size).toBe(1) // all equal
  })

  it('returns the leader and the runner-up when one type leads', () => {
    const s: Record<AptitudeType, number> = { nature: 1, tech: 7, people: 3, sign: 5, art: 2 }
    expect(leaders(s)).toEqual(['tech', 'sign'])
  })

  it('returns all tied leaders', () => {
    const s: Record<AptitudeType, number> = { nature: 6, tech: 6, people: 1, sign: 2, art: 2 }
    expect(leaders(s)).toEqual(['nature', 'tech'])
  })

  it('returns all five when every score is equal', () => {
    const s: Record<AptitudeType, number> = { nature: 3, tech: 3, people: 3, sign: 3, art: 3 }
    expect(leaders(s)).toHaveLength(5)
  })
})
