import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 360, height: 740 } })

test('main flow: city → questionnaire → results → programme → compare', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 54.5293, longitude: 36.2754 })
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url() + (r.postData() ?? '')))

  await page.goto('/')
  await page.getByRole('button', { name: /Подобрать/ }).click()
  await page.getByRole('button', { name: 'Определить автоматически' }).click()
  await expect(page.getByText('Это твой город?')).toBeVisible()
  await page.getByRole('button', { name: 'Всё верно' }).click()

  await page.getByRole('radio', { name: /11 класс/ }).click()
  await page.getByRole('button', { name: 'Далее' }).click()
  await page.getByRole('radio', { name: /^Вуз/ }).click()
  await page.getByRole('button', { name: 'Далее' }).click()
  for (const [name, score] of [['Русский язык', '82'], ['Математика (профиль)', '74'], ['Информатика', '78']] as const) {
    await page.getByRole('button', { name: 'Добавить предмет' }).click()
    await page.getByRole('button', { name: name, exact: true }).click()
    await page.getByLabel('Ожидаю').last().fill(score)
  }
  await page.getByRole('button', { name: 'Далее' }).click() // exams -> certificate
  await page.getByRole('button', { name: 'Пропустить' }).click() // certificate
  await page.getByRole('button', { name: 'Пропустить' }).click() // achievements
  await page.getByRole('button', { name: 'IT' }).click()
  await page.getByRole('button', { name: 'Далее' }).click()
  await page.getByRole('button', { name: 'Далее' }).click()
  await page.getByRole('button', { name: 'Показать программы' }).click()

  await expect(page.getByText(/программ · Калуга/)).toBeVisible()
  await expect(page.getByText('Оценка по данным прошлых лет, а не гарантия').first()).toBeVisible()
  await page.getByRole('button', { name: 'В сравнение' }).first().click()
  await page.getByRole('button', { name: 'В сравнение' }).first().click()
  await page.getByRole('link', { name: 'Подробнее' }).first().click()
  await expect(page).toHaveURL(/\/program\//)
  await expect(page.getByRole('img', { name: /Проходные баллы по годам\. / })).toBeVisible()
  await page.goBack()
  await page.getByRole('link', { name: /Сравнение/ }).first().click()
  await expect(page.getByRole('table')).toBeVisible()

  // Privacy: scores and coordinates stay in the browser.
  const sent = requests.filter((u) => !u.startsWith('http://localhost') || /\/api\//.test(u))
  for (const u of sent) expect(u).not.toMatch(/54\.52|36\.27|latitude|longitude/)
})

test('geolocation denied falls back to an approximate city that can be changed', async ({ page, context }) => {
  await context.clearPermissions()
  await page.goto('/city')
  await page.getByRole('button', { name: 'Определить автоматически' }).click()
  await expect(page.getByText('примерно').first()).toBeVisible()
  await page.getByRole('button', { name: 'изменить', exact: true }).click()
  await page.getByRole('combobox').fill('Калга')
  await page.getByRole('option', { name: /Калуга/ }).click()
  await expect(page.getByText('Это твой город?')).toBeVisible()
})

test('the delete button erases data from the browser', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('seeded')) {
      localStorage.setItem('seeded', '1')
      localStorage.setItem('postupay.profile', JSON.stringify({ v: 1, data: { cityId: 'kaluga', exams: [], achievements: [], spheres: [], priorities: { budgetOnly: false, dorm: false, form: 'any' }, relocate: 'near', step: 0, answered: true } }))
    }
  })
  await page.goto('/more')
  await page.getByRole('button', { name: 'Удалить мои данные' }).click()
  await page.getByRole('button', { name: 'Удалить', exact: true }).click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('postupay.profile'))).toBeNull()
})

test('map: switches to the list and shows the "without a point" notice', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('postupay.profile', JSON.stringify({ v: 1, data: { cityId: 'kaluga', cityConfirmed: true, exams: [], achievements: [], spheres: [], priorities: { budgetOnly: false, dorm: false, form: 'any' }, relocate: 'near', step: 0, answered: false } }))
  })
  await page.goto('/map')
  await expect(page.getByRole('application', { name: 'Карта заведений' })).toBeVisible()
  await page.getByRole('group', { name: 'Вид' }).getByRole('button', { name: 'Список' }).click()
  await expect(page.getByText(/Без точки на карте/)).toBeVisible()
  await expect(page.getByRole('article').first()).toBeVisible()
})
