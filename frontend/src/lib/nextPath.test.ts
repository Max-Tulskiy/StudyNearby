import { describe, expect, it } from 'vitest'
import { safeNextPath } from './nextPath'

describe('safeNextPath', () => {
  it('keeps a path inside the site', () => {
    expect(safeNextPath('/search')).toBe('/search')
    expect(safeNextPath('/wizard?step=2#top')).toBe('/wizard?step=2#top')
  })

  it.each([
    'https://example.org/',
    'http://example.org',
    '//example.org/',
    '/\\example.org/',
    '/\t/example.org',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'example.org',
    '',
    null,
    undefined,
    `/${'a'.repeat(300)}`,
  ])('sends %j home', (value) => {
    expect(safeNextPath(value)).toBe('/')
  })
})
