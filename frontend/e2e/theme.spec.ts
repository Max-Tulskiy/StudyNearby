import { expect, test } from '@playwright/test'

const bg = () => getComputedStyle(document.body).backgroundColor

test('follows the dark system preference on first visit', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  expect(await page.evaluate(bg)).toBe('rgb(15, 18, 24)')
})

test('follows the light system preference on first visit', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  expect(await page.evaluate(bg)).toBe('rgb(246, 247, 251)')
})

test('manual override applies at once and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Светлая' }).click()
  expect(await page.evaluate(bg)).toBe('rgb(246, 247, 251)')
  await page.reload()
  expect(await page.evaluate(bg)).toBe('rgb(246, 247, 251)')
  await expect(page.getByRole('button', { name: 'Светлая' })).toHaveAttribute('aria-pressed', 'true')
})
