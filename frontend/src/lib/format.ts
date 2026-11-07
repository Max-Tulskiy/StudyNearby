const nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

/** 4.6 -> "4,6"; 245000 -> "245 000" (non-breaking spaces). */
export const num = (n: number) => nf.format(n)

export const rub = (n: number) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few
  return many
}

export const programsWord = (n: number) => `${n} ${plural(n, 'программа', 'программы', 'программ')}`
export const institutionsWord = (n: number) => `${n} ${plural(n, 'заведение', 'заведения', 'заведений')}`
export const placesWord = (n: number) => `${n} ${plural(n, 'бюджетное', 'бюджетных', 'бюджетных')}`
export const totalPlacesWord = (n: number) => `${n} мест всего`

export const longDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })

export const shortDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })

/** Data older than 12 months is shown as possibly outdated. */
export const isStale = (iso: string, now = new Date()) => {
  const then = new Date(iso + 'T00:00:00')
  const limit = new Date(now)
  limit.setFullYear(limit.getFullYear() - 1)
  return then < limit
}
