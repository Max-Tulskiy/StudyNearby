import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { dataRoutes, withProfile } from './routes.ts'

for (const scheme of ['light', 'dark'] as const) {
  for (const route of dataRoutes) {
    test(`no accessibility violations on ${route} (${scheme})`, async ({ page }) => {
      await page.addInitScript(withProfile)
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      if (route === '/map') await page.waitForTimeout(600)
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        // Map tiles are third-party images drawn by Leaflet; the list view is the accessible alternative.
        .exclude('.leaflet-tile-pane')
        .analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
    })
  }
}

test('a11y of open dialogs and the questionnaire', async ({ page }) => {
  await page.addInitScript(withProfile)
  for (const route of ['/wizard', '/city', '/test']) {
    await page.goto(route)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(r.violations.map((v) => v.id), route).toEqual([])
  }
  await page.goto('/search')
  await page.getByRole('button', { name: /Фильтры/ }).click()
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => v.id)).toEqual([])
})
