import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { compareStore } from '../state/compare'
import { profileStore, type Profile } from '../state/profile'
import { answered, renderApp } from '../test/render'

afterEach(() => vi.restoreAllMocks())

describe('navigation', () => {
  it('has five tabs in Russian', () => {
    renderApp('/')
    const nav = screen.getByRole('navigation', { name: 'Основная навигация' })
    const labels = within(nav).getAllByRole('link').map((a) => a.textContent?.trim()).filter((t) => t !== 'Поступай рядом')
    expect(labels).toEqual(['Подбор', 'Поиск', 'Карта', 'Сравнение', 'Ещё'])
  })

  it('marks the current tab', () => {
    renderApp('/search')
    expect(screen.getByRole('link', { name: 'Поиск' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows the start screen before the questionnaire and results after it', async () => {
    const first = renderApp('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('рядом с домом')
    first.unmount()
    renderApp('/', answered)
    expect(await screen.findByRole('group', { name: 'Порядок' })).toBeInTheDocument()
  })
})

describe('questionnaire', () => {
  it('does not restore deleted exams when a score is edited before the storage event', () => {
    renderApp('/wizard', { status: 'g11', step: 2, exams: [{ subject: 'rus', kind: 'planned', score: 78 }] })
    const input = screen.getByLabelText('Ожидаю')
    localStorage.removeItem('postupay.profile')
    fireEvent.change(input, { target: { value: '79' } })
    expect(profileStore.get().exams).toEqual([])
    expect(localStorage.getItem('postupay.profile')).toBeNull()
  })

  it('rejects a score above 100 and accepts 78', async () => {
    renderApp('/wizard', { status: 'g11', step: 2 })
    await userEvent.click(screen.getByRole('button', { name: 'Добавить предмет' }))
    await userEvent.click(screen.getByRole('button', { name: 'Русский язык' }))
    const input = screen.getByLabelText('Ожидаю')
    await userEvent.type(input, '105')
    expect(await screen.findByRole('alert')).toHaveTextContent('Балл должен быть от 0 до 100')
    await userEvent.clear(input)
    await userEvent.type(input, '78')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(profileStore.get().exams[0]).toMatchObject({ subject: 'rus', score: 78 })
  })

  it('does not store an invalid score', async () => {
    renderApp('/wizard', { status: 'g11', step: 2 })
    await userEvent.click(screen.getByRole('button', { name: 'Добавить предмет' }))
    await userEvent.click(screen.getByRole('button', { name: 'Русский язык' }))
    await userEvent.type(screen.getByLabelText('Ожидаю'), '105')
    expect(profileStore.get().exams[0].score).toBeUndefined()
  })

  it('accepts a certificate average of 4.6', () => {
    renderApp('/wizard', { status: 'g11', step: 3 })
    fireEvent.change(screen.getByLabelText(/Средний балл, от 3,0 до 5,0/), { target: { value: '4.6' } })
    expect(profileStore.get().certAvg).toBe(4.6)
    expect(screen.getByText('4,6')).toBeInTheDocument()
  })

  it('lets the student skip a question and go back', async () => {
    renderApp('/wizard', { status: 'g11', step: 1 })
    await userEvent.click(screen.getByRole('button', { name: 'Пропустить' }))
    expect(screen.getByText(/Шаг 3 из 8/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Назад' }))
    expect(screen.getByText(/Шаг 2 из 8/)).toBeInTheDocument()
  })

  it('skips the exam step for ninth-graders', () => {
    renderApp('/wizard', { status: 'g9', step: 2 })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Средний балл аттестата')
    expect(screen.getByText(/Шаг 3 из 7/)).toBeInTheDocument()
  })

  it('resumes at the same step after a reload', () => {
    renderApp('/wizard', { status: 'g11', step: 5 })
    expect(screen.getByText(/Шаг 6 из 8/)).toBeInTheDocument()
  })

  it('asks for no name, school or contact details', () => {
    const forbidden = /имя|фамилия|школ[аы]\b|телефон|почт|e-?mail|здоровь|льгот/i
    for (let step = 0; step < 8; step++) {
      const { unmount } = renderApp('/wizard', { status: 'g11', step })
      expect(screen.getByRole('heading', { level: 1 }).textContent).not.toMatch(forbidden)
      expect(document.querySelector('input[type=email], input[type=tel], input[name*=name]')).toBeNull()
      unmount()
    }
  })

  it('starts a new pass from empty answers, keeping the city', async () => {
    renderApp('/wizard', answered)
    expect(screen.getByText(/Шаг 1 из 8/)).toBeInTheDocument()
    const p = profileStore.get()
    expect(p).toMatchObject({ cityId: '1', exams: [], spheres: [] })
    expect([p.level, p.status]).toEqual([undefined, undefined])
  })

  it('drops the exam scores of a student who turns out to be in grade 8', async () => {
    renderApp('/wizard', { ...answered, answered: false, status: 'g8', level: 'college', step: 6 })
    await userEvent.click(screen.getByRole('button', { name: 'Показать программы' }))
    expect(profileStore.get()).toMatchObject({ answered: true, exams: [], level: 'college' })
  })

  it('finishes with answers stored only locally', async () => {
    renderApp('/wizard', { status: 'g11', level: 'university', step: 7 })
    await userEvent.click(screen.getByRole('button', { name: 'Показать программы' }))
    expect(profileStore.get().answered).toBe(true)
    expect(localStorage.getItem('postupay.profile')).toContain('"answered":true')
  })
})

describe('city detection', () => {
  const mockGeo = (impl: (ok: PositionCallback, fail: PositionErrorCallback) => void) => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: impl } })
  }

  it('does not ask for the location when the page opens', () => {
    const spy = vi.fn()
    mockGeo(spy)
    renderApp('/city')
    expect(spy).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Определить автоматически' })).toBeInTheDocument()
  })

  it('turns coordinates into a city and stores no coordinates', async () => {
    mockGeo((ok) => ok({ coords: { latitude: 55.0968, longitude: 36.6101 } } as GeolocationPosition))
    renderApp('/city')
    await userEvent.click(screen.getByRole('button', { name: 'Определить автоматически' }))
    expect(await screen.findByText(/Обнинск, Калужская область/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Всё верно' }))
    expect(profileStore.get().cityId).toBe('2')
    const stored = localStorage.getItem('postupay.profile') ?? ''
    expect(stored).not.toMatch(/55\.09|36\.61|latitude|longitude/)
  })

  it('offers manual choice when permission is denied', async () => {
    mockGeo((_ok, fail) => fail({ code: 1, message: 'denied' } as GeolocationPositionError))
    renderApp('/city')
    await userEvent.click(screen.getByRole('button', { name: 'Определить автоматически' }))
    expect(await screen.findByRole('combobox')).toBeInTheDocument()
    expect(profileStore.get().cityId).toBeUndefined()
  })

  it('offers manual choice with typo-tolerant suggestions', async () => {
    renderApp('/city')
    await userEvent.click(screen.getByRole('button', { name: 'Выбрать город вручную' }))
    await userEvent.type(screen.getByRole('combobox'), 'Калга')
    const option = await screen.findByRole('option', { name: /Калуга/ })
    expect(option).toHaveTextContent('Калужская область')
    await userEvent.click(option)
    expect(await screen.findByText(/Это твой город/)).toBeInTheDocument()
  })

  it('shows the region next to a city name that exists in several places', async () => {
    renderApp('/city')
    await userEvent.click(screen.getByRole('button', { name: 'Выбрать город вручную' }))
    await userEvent.type(screen.getByRole('combobox'), 'Ка')
    const options = await screen.findAllByRole('option')
    expect(options.length).toBeGreaterThan(1)
    for (const o of options) expect(o.textContent).toMatch(/область|Республика|Москва/)
  })

  it('works with a region only', async () => {
    renderApp('/city')
    await userEvent.click(screen.getByRole('button', { name: 'Выбрать город вручную' }))
    await userEvent.click(screen.getByRole('button', { name: /выбрать только регион/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Тульская область' }))
    expect(profileStore.get()).toMatchObject({ regionCode: 'RU-TUL' })
    expect(profileStore.get().cityId).toBeUndefined()
  })

  it('can be skipped', async () => {
    renderApp('/city')
    await userEvent.click(screen.getByRole('button', { name: 'Пропустить' }))
    expect(profileStore.get().citySkipped).toBe(true)
  })
})

describe('results', () => {
  it('always puts the disclaimer next to a chance', async () => {
    renderApp('/', answered)
    await screen.findAllByRole('article')
    const cards = screen.getAllByRole('article')
    for (const card of cards) {
      if (within(card).queryByText(/шанс|допускаешься|Мало данных|Нет данных|Добавь балл/)) {
        expect(within(card).getByText('Оценка по данным прошлых лет, а не гарантия')).toBeInTheDocument()
      }
    }
  })

  it('shows chance by word and icon, not colour alone', async () => {
    renderApp('/', answered)
    await screen.findAllByRole('article')
    const badge = document.querySelector('.ch')!
    expect(badge.textContent).toMatch(/шанс/)
    expect(badge.querySelector('svg')).not.toBeNull()
  })

  it('offers to widen the search when nothing matches', async () => {
    renderApp('/', { ...answered, relocate: 'city', priorities: { budgetOnly: true, form: 'any', maxTuition: 1 }, spheres: [], exams: [{ subject: 'chem', kind: 'planned', score: 50 }, { subject: 'bio', kind: 'planned', score: 50 }] })
    expect(await screen.findByText('По этим условиям пусто')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Добавить соседние регионы/ })).toBeInTheDocument()
  })

  it('opens the chance explanation', async () => {
    renderApp('/', answered)
    await userEvent.click(await screen.findByRole('button', { name: /Как мы считаем шанс/ }))
    expect(await screen.findByText(/Сравниваем твои баллы с проходными/)).toBeInTheDocument()
  })
})

describe('program page', () => {
  it('labels an unsplit place count as total places', async () => {
    renderApp('/program/kgu-eco', answered)
    expect(await screen.findByText('35 мест всего')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /мест всего 35/ })).toBeInTheDocument()
    expect(screen.queryByText('35 бюджетных')).toBeNull()
  })
  it('shows the history chart, the exam groups and the source', async () => {
    renderApp('/program/bmstu-k-ivt', answered)
    expect(await screen.findByRole('heading', { name: 'Информатика и вычислительная техника' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Проходные баллы по годам/ })).toBeInTheDocument()
    expect(screen.getByText(/русский язык, математика, физика или информатика/i)).toBeInTheDocument()
    expect(screen.getByText(/Собрано автоматически|Проверено вручную/)).toBeInTheDocument()
    expect(screen.getByText('Оценка по данным прошлых лет, а не гарантия')).toBeInTheDocument()
  })

  it('explains a missing score instead of showing a chance', async () => {
    renderApp('/program/bmstu-k-ivt', { ...answered, exams: [{ subject: 'rus', kind: 'planned', score: 82 }] })
    expect(screen.queryByText(/около \d+%/)).toBeNull()
    expect(await screen.findByText(/Добавь балл/)).toBeInTheDocument()
  })

  it('shows only the comparison with the last year for one year of data', async () => {
    renderApp('/program/oryol-pi', answered)
    expect(await screen.findByText('Мало данных')).toBeInTheDocument()
    expect(screen.queryByText(/около \d+%/)).toBeNull()
  })

  it('says there is no data for a programme without history', async () => {
    renderApp('/program/bgtu-ivt', answered)
    expect((await screen.findAllByText(/Нет данных о прошлых годах/)).length).toBeGreaterThan(0)
  })
})

describe('institution page', () => {
  it('labels total places in the programme list', async () => {
    renderApp('/institution/kgu', answered)
    expect(await screen.findByText(/35 мест всего/)).toBeInTheDocument()
  })
  it('shows a notice and known directions when data is not collected', async () => {
    renderApp('/institution/obninsk-college', answered)
    expect(await screen.findByText('Подробные данные пока не собраны')).toBeInTheDocument()
    expect(screen.getByText('Поварское дело')).toBeInTheDocument()
  })
  it('shows no dead link when the site is unknown', async () => {
    renderApp('/institution/obninsk-college', answered)
    expect(await screen.findByText('Сайт')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Открыть сайт|Сайт колледжа/ })).toBeNull()
    expect(screen.getByText(/Вернись позже/)).toBeInTheDocument()
  })
  it('offers the head institution site to a branch without its own', async () => {
    renderApp('/institution/mephi-obninsk', answered)
    const link = await screen.findByRole('link', { name: /Сайт головного вуза/ })
    expect(link).toHaveAttribute('href', 'https://mephi.ru/')
  })
  it('lists programmes of a collected institution', async () => {
    renderApp('/institution/bmstu-kaluga', answered)
    expect(await screen.findByRole('heading', { name: /Программы · 3/ })).toBeInTheDocument()
  })
})

describe('search', () => {
  it('tolerates a typo in the query', async () => {
    renderApp('/search?q=Баумн', answered)
    const hits = await screen.findAllByText(/МГТУ им. Н. Э. Баумана/)
    expect(hits.length).toBeGreaterThan(0)
  })
  it('explains an empty result and offers to widen', async () => {
    renderApp('/search?q=ветеринар&scope=own', answered)
    expect(await screen.findByText('Ничего не нашлось')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Искать в соседних регионах' })).toBeInTheDocument()
  })
  it('restores filters from the address', async () => {
    renderApp('/search?type=college&scope=all', answered)
    const cards = await screen.findAllByRole('article')
    for (const c of cards) expect(c.textContent).toMatch(/Колледж/)
  })
})

describe('compare', () => {
  it('puts an unsplit count in the total places row', async () => {
    renderApp('/compare', answered)
    compareStore.set(['kgu-eco'])
    const table = await screen.findByRole('table')
    expect(within(table).getByRole('row', { name: /Мест всего/ })).toHaveTextContent('35')
    expect(within(table).getByRole('row', { name: /Бюджетных мест/ })).toHaveTextContent('—')
  })
  it('limits the list to three and tells why', async () => {
    renderApp('/', answered)
    const buttons = await screen.findAllByRole('button', { name: 'В сравнение' })
    for (let i = 0; i < 3; i++) await userEvent.click((await screen.findAllByRole('button', { name: 'В сравнение' }))[0])
    expect(compareStore.get()).toHaveLength(3)
    await userEvent.click(screen.getAllByRole('button', { name: 'В сравнение' })[0])
    expect(await screen.findByText(/уже три программы/)).toBeInTheDocument()
    expect(compareStore.get()).toHaveLength(3)
    void buttons
  })

  it('shows an empty state with a way forward', () => {
    renderApp('/compare', answered)
    expect(screen.getByText('Пока нечего сравнивать')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Открыть поиск' })).toBeInTheDocument()
  })

  it('highlights rows that differ and removes items', async () => {
    renderApp('/compare', answered)
    compareStore.set(['bmstu-k-ivt', 'kgu-pi'])
    const table = await screen.findByRole('table')
    expect(within(table).getAllByText(/отличается/).length).toBeGreaterThan(0)
    expect(within(table).getByRole('rowheader', { name: /Город/ })).toBeInTheDocument()
    await userEvent.click(within(table).getAllByRole('button', { name: /Убрать из сравнения/ })[0])
    expect(compareStore.get()).toHaveLength(1)
    expect(screen.getByText('Оценка по данным прошлых лет, а не гарантия')).toBeInTheDocument()
  })
})

describe('my data', () => {
  it.each<[string, Partial<Profile>]>([
    ['certificate average', { certAvg: 4.6 }],
    ['region', { regionCode: 'RU-KLU' }],
    ['aptitude result', { aptitude: { scores: { nature: 0, tech: 3, people: 0, sign: 0, art: 0 }, leaders: ['tech'] } }],
    ['draft priorities', { priorities: { budgetOnly: true, form: 'any' } }],
    ['wizard progress', { step: 2 }],
  ])('can delete a profile containing only %s', (_label, profile) => {
    renderApp('/more', profile)
    expect(screen.getByRole('button', { name: 'Удалить мои данные' })).toBeEnabled()
  })

  it('updates the delete button when a comparison list changes in another tab', () => {
    renderApp('/more')
    const button = screen.getByRole('button', { name: 'Удалить мои данные' })
    expect(button).toBeDisabled()
    const key = 'postupay.compare'
    const newValue = JSON.stringify({ v: 1, data: ['kgu-pi'] })
    localStorage.setItem(key, newValue)
    fireEvent(window, new StorageEvent('storage', { storageArea: localStorage, key, newValue }))
    expect(button).toBeEnabled()
    localStorage.removeItem(key)
    fireEvent(window, new StorageEvent('storage', { storageArea: localStorage, key }))
    expect(button).toBeDisabled()
  })

  it('deletes everything after confirmation', async () => {
    renderApp('/more', answered)
    compareStore.set(['kgu-pi'])
    localStorage.setItem('postupay.theme', 'dark')
    localStorage.setItem('postupay.regions', '[]')
    await userEvent.click(screen.getByRole('button', { name: 'Удалить мои данные' }))
    await screen.findByText('Удалить твои данные?')
    expect(document.querySelector('dialog[open]')).not.toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }))
    await waitFor(() => expect(profileStore.get().answered).toBe(false))
    expect(compareStore.get()).toEqual([])
    expect(localStorage.getItem('postupay.profile')).toBeNull()
    expect(localStorage.getItem('postupay.compare')).toBeNull()
    expect(localStorage.getItem('postupay.theme')).toBe('dark')
    expect(localStorage.getItem('postupay.regions')).toBe('[]')
  })

  it('reports a partial failure and lets the student retry', async () => {
    renderApp('/more', answered)
    compareStore.set(['kgu-pi'])
    const removeItem = Storage.prototype.removeItem
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(function (this: Storage, key) {
      if (key === 'postupay.profile') throw new Error('blocked')
      removeItem.call(this, key)
    })
    const button = screen.getByRole('button', { name: 'Удалить мои данные' })
    await userEvent.click(button)
    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Не получилось удалить все данные. Попробуй ещё раз.')
    expect(localStorage.getItem('postupay.profile')).not.toBeNull()
    expect(localStorage.getItem('postupay.compare')).toBeNull()

    remove.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }))
    expect(screen.getByText('Данные удалены из этого браузера')).toBeInTheDocument()
    expect(button).toBeDisabled()
  })

  it('lets the student open More and delete data when the API is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'))
    renderApp('/', answered, false)
    await screen.findByText('Не получилось загрузить')
    await userEvent.click(screen.getByRole('link', { name: 'Ещё' }))
    await userEvent.click(screen.getByRole('button', { name: 'Удалить мои данные' }))
    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }))
    expect(screen.getByText('Данные удалены из этого браузера')).toBeInTheDocument()
    expect(localStorage.getItem('postupay.profile')).toBeNull()
  })

  it('shows what the app knows', () => {
    renderApp('/more', answered)
    expect(screen.getByText('Русский язык')).toBeInTheDocument()
  })

  it('says on the privacy page what the server logs, and that scores stay in the browser', () => {
    renderApp('/privacy')
    expect(screen.getByText(/IP-адрес, адрес запроса и браузер/)).toBeInTheDocument()
    expect(screen.getByText(/Баллы и ответы на наш сервер не уходят/)).toBeInTheDocument()
    expect(screen.queryByText(/Анонимная статистика/)).toBeNull()
  })

  it('applies a theme override at once', async () => {
    renderApp('/more')
    await userEvent.click(screen.getByRole('button', { name: 'Тёмная' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('aptitude test', () => {
  it('goes through 15 questions and shows two leading types with a disclaimer', async () => {
    renderApp('/test')
    for (let i = 0; i < 15; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Оба одинаково' }))
    }
    expect(await screen.findByText('Похоже, тебе ближе всего')).toBeInTheDocument()
    expect(screen.getByText(/не диагноз/)).toBeInTheDocument()
  })

  it('adds spheres to the interests only after confirmation', async () => {
    renderApp('/test')
    for (let i = 0; i < 15; i++) await userEvent.click(screen.getByRole('button', { name: 'Оба одинаково' }))
    await screen.findByText('Похоже, тебе ближе всего')
    expect(profileStore.get().spheres).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Добавить в интересы' }))
    expect(profileStore.get().spheres.length).toBeGreaterThan(0)
  })

  it('returns to the first question if the result is deleted in another tab', async () => {
    renderApp('/test')
    for (let i = 0; i < 15; i++) await userEvent.click(screen.getByRole('button', { name: 'Оба одинаково' }))
    await screen.findByText('Похоже, тебе ближе всего')
    const key = 'postupay.profile'
    localStorage.removeItem(key)
    fireEvent(window, new StorageEvent('storage', { storageArea: localStorage, key }))
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    expect(localStorage.getItem(key)).toBeNull()
  })
})
