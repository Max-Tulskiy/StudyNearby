import { test as base, expect } from '@playwright/test'
import { apiFixture } from '../src/test/fixtures/api.ts'

export const test = base.extend<{ mockCatalog: void }>({
  mockCatalog: [async ({ page }, use) => {
    await page.route('**/api/**', async (route) => {
      const result = apiFixture(route.request().url())
      await route.fulfill({ status: result.status, contentType: 'application/json', body: JSON.stringify(result.body) })
    })
    await use()
  }, { auto: true }],
})
export { expect }
