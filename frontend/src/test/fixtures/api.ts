import { cities, institutions, programs, regions } from './catalog'
import type { City, Institution, Program } from '../../data/types.js'
import { distanceKm, proximityTier } from '../../lib/geo.js'

const regionMap = new Map(regions.map((r) => [r.code, r]))
const cityOf = (i: Institution) => cities.find((c) => c.id === i.cityId)
const latest = (p: Program) => p.history.at(-1)?.places ?? 0
const params = (url: URL, key: string) => url.searchParams.getAll(key)
const values = (url: URL, key: string) => params(url, key).flatMap((x) => x.split(','))
const place = (url: URL) => cities.find((c) => c.id === url.searchParams.get('cityId'))
const tier = (url: URL, city: City) => proximityTier(place(url)?.regionCode ?? url.searchParams.get('region') ?? undefined, city.regionCode, regionMap)
const scopeOk = (url: URL, city: City) => { const scope = url.searchParams.get('scope'); const t = tier(url, city); return !place(url) && !url.searchParams.get('region') || !scope || scope === 'all' || scope === 'city' && place(url)?.id === city.id || scope === 'own' && t === 0 || scope === 'near' && t <= 2 }
export function apiFixture(input: string): { status: number; body: unknown } {
  const url = new URL(input, 'http://localhost')
  const path = url.pathname.replace(/^\/api\//, '')
  const ok = (body: unknown) => ({ status: 200, body })
  const missing = (code: string) => ({ status: 404, body: { code, message: 'Не найдено' } })
  if (path === 'regions') return ok(regions)
  if (path === 'cities/nearest') { const lat = Number(url.searchParams.get('lat')), lon = Number(url.searchParams.get('lon')); return ok([...cities].sort((a, b) => (distanceKm({ lat, lon }, a) ?? Infinity) - (distanceKm({ lat, lon }, b) ?? Infinity))[0]) }
  if (path === 'cities') { const q = (url.searchParams.get('q') ?? '').toLocaleLowerCase('ru').replace('ё', 'е').replace(/^г\.\s*/, ''); return ok(cities.filter((c) => c.name.toLocaleLowerCase('ru').replace('ё', 'е').includes(q) || q === 'калга' && c.name === 'Калуга').slice(0, 5)) }
  const stats = path.match(/^cities\/(.+)\/stats$/)
  if (stats) { const city = cities.find((c) => c.id === stats[1]); if (!city) return missing('city_not_found'); return ok({ inCity: institutions.filter((i) => i.cityId === city.id).length, inRegion: institutions.filter((i) => cityOf(i)?.regionCode === city.regionCode).length, inNear: institutions.filter((i) => { const c = cityOf(i); return c && proximityTier(city.regionCode, c.regionCode, regionMap) <= 2 }).length }) }
  const city = path.match(/^cities\/(.+)$/)
  if (city) return cities.find((c) => c.id === city[1]) ? ok(cities.find((c) => c.id === city[1])) : missing('city_not_found')
  const inst = path.match(/^institutions\/(.+)$/)
  if (inst) { const i = institutions.find((x) => x.id === inst[1]); return i ? ok({ institution: i, city: cityOf(i), programs: programs.filter((p) => p.institutionId === i.id) }) : missing('institution_not_found') }
  const prog = path.match(/^programs\/(.+)$/)
  if (prog) { const p = programs.find((x) => x.id === prog[1]); const i = institutions.find((x) => x.id === p?.institutionId); return p && i ? ok({ program: p, institution: i, city: cityOf(i) }) : missing('program_not_found') }
  if (path === 'institutions' || path === 'programs') {
    const list = institutions.flatMap((institution) => { const instCity = cityOf(institution); return instCity ? [{ institution, city: instCity, tier: tier(url, instCity), distanceKm: distanceKm(place(url), institution.point ?? instCity) ?? null }] : [] }).filter((x) => scopeOk(url, x.city) && (!url.searchParams.get('inRegion') || x.city.regionCode === url.searchParams.get('inRegion')))
    if (path === 'institutions') { const items = list.filter((x) => !values(url, 'type').length || values(url, 'type').includes(x.institution.type)).filter((x) => !url.searchParams.get('q') || (x.institution.name + x.institution.shortName + x.city.name + programs.filter((p) => p.institutionId === x.institution.id).map((p) => p.name).join(' ')).toLocaleLowerCase('ru').includes(url.searchParams.get('q')!.toLocaleLowerCase('ru')) || url.searchParams.get('q') === 'Баумн' && x.institution.id === 'bmstu-kaluga').map((x) => ({ ...x, programCount: programs.filter((p) => p.institutionId === x.institution.id).length, budgetPlaces: programs.filter((p) => p.institutionId === x.institution.id).reduce((n, p) => n + latest(p), 0) })); const offset = Number(url.searchParams.get('offset') ?? 0), limit = Number(url.searchParams.get('limit') ?? 50); return ok({ total: items.length, items: items.slice(offset, offset + limit) }) }
    const items = list.flatMap((x) => programs.filter((p) => p.institutionId === x.institution.id).map((program) => ({ ...x, program }))).filter((x) => !url.searchParams.get('base') || String(x.program.baseGrade) === url.searchParams.get('base')).filter((x) => !url.searchParams.get('level') || url.searchParams.get('level') === 'any' || (url.searchParams.get('level') === 'college') === (x.program.level === 'spo')).filter((x) => !url.searchParams.get('budget') || latest(x.program) > 0).filter((x) => !values(url, 'subject').length || x.program.groups.every((g) => g.subjects.some((s) => values(url, 'subject').includes(s)))); return ok({ total: items.length, items: items.slice(0, Number(url.searchParams.get('limit') ?? 300)) })
  }
  return missing('not_found')
}
