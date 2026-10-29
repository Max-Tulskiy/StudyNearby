import { expect, test } from '@playwright/test'
import { routes } from './routes.ts'

const viewports = [
  { name: 'phone 360', width: 360, height: 740 },
  { name: 'desktop 1280', width: 1280, height: 800 },
]

for (const vp of viewports) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })

    for (const route of routes) {
      test(`no horizontal scroll on ${route}`, async ({ page }) => {
        await page.goto(route)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow).toBeLessThanOrEqual(0)
      })

      test(`touch targets are at least 44px on ${route}`, async ({ page }) => {
        await page.goto(route)
        const tooSmall = await page.evaluate(() => {
          const result: string[] = []
          for (const el of document.querySelectorAll<HTMLElement>('a, button, input, select, textarea')) {
            if (el.matches('.sr-only')) continue
            const box = el.getBoundingClientRect()
            if (box.width === 0 && box.height === 0) continue
            if (box.width < 44 || box.height < 44) {
              result.push(`${el.tagName} "${el.textContent?.trim()}" ${Math.round(box.width)}x${Math.round(box.height)}`)
            }
          }
          return result
        })
        expect(tooSmall).toEqual([])
      })
    }
  })
}

test('phone: navigation is a bottom bar with five items', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/catalog')
  const nav = page.getByRole('navigation', { name: 'Основная навигация' })
  const box = await nav.boundingBox()
  expect(box).not.toBeNull()
  expect(Math.round(box!.y + box!.height)).toBe(740)
  await expect(nav.getByRole('link')).toHaveCount(5)
  await expect(nav.getByRole('link', { name: 'Каталог' })).toHaveAttribute('aria-current', 'page')
})

test('desktop: navigation is a left side bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const box = await page.getByRole('navigation', { name: 'Основная навигация' }).boundingBox()
  expect(box!.x).toBe(0)
  expect(box!.width).toBeGreaterThan(200)
})

test('keyboard: every destination can be focused and activated', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab') // skip link
  for (const label of ['Подбор', 'Каталог', 'Карта', 'Сравнение', 'Профиль']) {
    await page.keyboard.press('Tab')
    const focused = page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: label, exact: true })
    await expect(focused).toBeFocused()
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/profile$/)
})
