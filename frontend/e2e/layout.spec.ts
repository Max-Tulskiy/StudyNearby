import { expect, test } from './api.ts'
import { dataRoutes, withProfile } from './routes.ts'

const viewports = [
  { name: 'phone 360', width: 360, height: 740 },
  { name: 'desktop 1280', width: 1280, height: 800 },
]

for (const vp of viewports) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(withProfile)
    })

    for (const route of dataRoutes) {
      test(`no horizontal scroll on ${route}`, async ({ page }) => {
        await page.goto(route)
        await page.waitForLoadState('networkidle')
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(overflow).toBeLessThanOrEqual(0)
      })

      test(`controls are at least 44px on ${route}`, async ({ page }) => {
        await page.goto(route)
        await page.waitForLoadState('networkidle')
        const tooSmall = await page.evaluate(() => {
          const result: string[] = []
          const all = document.querySelectorAll<HTMLElement>('a, button, input, select, textarea')
          for (const el of all) {
            if (el.closest('.ymap') && !el.matches('.ypin')) continue // the map's own copyright links
            if (el.matches('.skip, .sr-only')) continue
            // Links inside a sentence are exempt (WCAG 2.2 target size, inline exception).
            if (el.matches('a') && el.closest('p, li')) continue
            const box = el.getBoundingClientRect()
            if (box.width === 0 && box.height === 0) continue
            if (box.width < 44 || box.height < 44) {
              result.push(`${el.tagName} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(box.width)}x${Math.round(box.height)}`)
            }
          }
          return result
        })
        expect(tooSmall).toEqual([])
      })
    }
  })
}

test('phone: navigation is a bottom bar with five tabs', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/search')
  const nav = page.getByRole('navigation', { name: 'Основная навигация' })
  const box = await nav.boundingBox()
  expect(Math.round(box!.y + box!.height)).toBe(740)
  await expect(nav.locator('a:visible')).toHaveCount(5)
  await expect(nav.getByRole('link', { name: 'Поиск' })).toHaveAttribute('aria-current', 'page')
})

test('desktop: navigation is a left side bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const box = await page.getByRole('navigation', { name: 'Основная навигация' }).boundingBox()
  expect(box!.x).toBe(0)
  expect(box!.width).toBeGreaterThan(200)
})

test('phone: detail pages hide the bottom bar and offer their own action', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript(withProfile)
  await page.goto('/program/bmstu-k-ivt')
  await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toBeHidden()
  await expect(page.getByRole('button', { name: /сравнени/ })).toBeVisible()
})

for (const vp of viewports) {
  test(`${vp.name}: total places are labelled without overflow`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.addInitScript(withProfile)
    await page.goto('/program/kgu-eco')
    await expect(page.getByText('35 мест всего')).toBeVisible()
    await expect(page.getByText('35 бюджетных')).toHaveCount(0)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test('keyboard: every tab can be focused and activated', async ({ page }) => {
  await page.goto('/')
  // The regions load before the shell is drawn; tab only once the navigation is there.
  await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toBeVisible()
  await page.keyboard.press('Tab') // skip link
  for (const label of ['Подбор', 'Поиск', 'Карта', 'Сравнение', 'Ещё']) {
    await page.keyboard.press('Tab')
    // On wide screens the brand link comes first.
    if (label === 'Подбор' && (await page.getByRole('link', { name: /Поступай рядом/ }).first().evaluate((el) => el === document.activeElement))) {
      await page.keyboard.press('Tab')
    }
    await expect(page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: label })).toBeFocused()
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/more$/)
})
