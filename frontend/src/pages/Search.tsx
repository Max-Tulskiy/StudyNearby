import { useInfiniteQuery } from '@tanstack/react-query'
import { useDeferredValue, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getCity, getRegion, institutionViews, type Filters } from '../data/api'
import { regionMap } from '../data/api'
import { institutionTypeNames, sphereNames, subjectNames } from '../data/labels'
import type { InstitutionType, Sphere, SubjectId } from '../data/types'
import { institutionsWord } from '../lib/format'
import { useProfile } from '../state/profile'
import { InstitutionCard } from '../ui/Cards'
import { Icon } from '../ui/Icon'
import { ICheck, ISearch, ISliders, IX } from '../ui/icons'
import { Modal } from '../ui/Modal'
import { EmptyView, ErrorView, LoadingList } from '../ui/States'
import { PageTitle } from '../ui/TopBar'
import { CompareBar } from '../ui/CompareBar'

/** The most recent catalog filters, so the map shows the same selection. Memory only. */
let remembered = ''
export const rememberFilters = (query: string) => { remembered = query }
export const recallFilters = () => remembered

export type State = {
  q: string
  scope: Filters['scope']
  types: InstitutionType[]
  base?: 9 | 11
  region?: string
  spheres: Sphere[]
  subjects: SubjectId[]
  budget: boolean
  dorm: boolean
}

export const scopeLabels: { id: Filters['scope']; label: string }[] = [
  { id: 'own', label: 'Только мой регион' },
  { id: 'near', label: 'Мой регион и соседние' },
  { id: 'all', label: 'Вся Россия' },
]

/** The API rejects longer queries (backend SEARCH_MAX_LENGTH). */
export const QUERY_MAX_LENGTH = 100

/** The address reflects the filters so a copied link opens the same list. */
export function readState(p: URLSearchParams, hasPlace: boolean): State {
  // A link can be edited by hand: only known values are taken, the rest is dropped.
  const list = <T extends string>(k: string, known: Record<T, string>) =>
    [...new Set((p.get(k) ?? '').split(','))].filter((v): v is T => Object.hasOwn(known, v))
  const scope = p.get('scope')
  return {
    q: (p.get('q') ?? '').slice(0, QUERY_MAX_LENGTH),
    scope: scope === 'own' || scope === 'near' || scope === 'all' ? scope : hasPlace ? 'near' : 'all',
    types: list<InstitutionType>('type', institutionTypeNames),
    base: p.get('base') === '9' ? 9 : p.get('base') === '11' ? 11 : undefined,
    region: p.get('region') ?? undefined,
    spheres: list<Sphere>('sphere', sphereNames),
    subjects: list<SubjectId>('subj', subjectNames),
    budget: p.get('budget') === '1',
    dorm: p.get('dorm') === '1',
  }
}

export function writeState(s: State, hasPlace: boolean): URLSearchParams {
  const p = new URLSearchParams()
  if (s.q) p.set('q', s.q)
  if (s.scope !== (hasPlace ? 'near' : 'all')) p.set('scope', s.scope)
  if (s.types.length) p.set('type', s.types.join(','))
  if (s.base) p.set('base', String(s.base))
  if (s.region) p.set('region', s.region)
  if (s.spheres.length) p.set('sphere', s.spheres.join(','))
  if (s.subjects.length) p.set('subj', s.subjects.join(','))
  if (s.budget) p.set('budget', '1')
  if (s.dorm) p.set('dorm', '1')
  return p
}

export const toFilters = (s: State): Filters => ({
  scope: s.scope, query: s.q, types: s.types, baseGrade: s.base, regionCode: s.region,
  spheres: s.spheres, subjects: s.subjects, budget: s.budget, dorm: s.dorm,
})

export const activeCount = (s: State) =>
  (s.types.length ? 1 : 0) + (s.base ? 1 : 0) + (s.region ? 1 : 0) + (s.spheres.length ? 1 : 0) + (s.subjects.length ? 1 : 0) + (s.budget ? 1 : 0) + (s.dorm ? 1 : 0)

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} className={`chip ${on ? 'on' : ''}`} onClick={onClick}>
      {on ? <Icon as={ICheck} size={16} /> : null}{children}
    </button>
  )
}

export function FiltersSheet({ open, onClose, state, set, count }: { open: boolean; onClose: () => void; state: State; set: (s: State) => void; count: number }) {
  const profile = useProfile()
  const [allSpheres, setAllSpheres] = useState(false)
  const spheres = Object.keys(sphereNames) as Sphere[]
  const shown = allSpheres ? spheres : spheres.slice(0, 3)
  const reset = () => set({ ...state, types: [], base: undefined, region: undefined, spheres: [], subjects: [], budget: false, dorm: false })
  const myExams = profile.exams.map((e) => e.subject)
  const types: InstitutionType[] = ['university', 'branch', 'college']
  return (
    <Modal open={open} onClose={onClose} variant="sheet" label="Фильтры">
      <div className="sheet-head">
        <h2 className="t3">Фильтры</h2>
        <div className="rw g4">
          <button type="button" className="lnk" onClick={reset}>Сбросить</button>
          <button type="button" className="ib" aria-label="Закрыть" onClick={onClose}><Icon as={IX} /></button>
        </div>
      </div>
      <div className="sheet-body">
        <fieldset className="col g8" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="lbl" style={{ marginBottom: 8 }}>Тип</legend>
          <div className="rw wrap g8">{types.map((t) => <Chip key={t} on={state.types.includes(t)} onClick={() => set({ ...state, types: toggle(state.types, t) })}>{institutionTypeNames[t]}</Chip>)}</div>
        </fieldset>
        <div className="fld">
          <span className="lbl" id="base-l">Поступление после</span>
          <div className="seg" role="group" aria-labelledby="base-l">
            {([[9, '9 класса'], [11, '11 класса'], [undefined, 'Не важно']] as const).map(([v, l]) => (
              <button key={l} type="button" className={state.base === v ? 'on' : ''} aria-pressed={state.base === v} onClick={() => set({ ...state, base: v })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="fld">
          <label className="lbl" htmlFor="region">Регион</label>
          <select id="region" className="inp" value={state.region ?? ''} onChange={(e) => set({ ...state, region: e.target.value || undefined })}>
            <option value="">Любой</option>
            {[...regionMap.values()].map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
          </select>
        </div>
        <fieldset className="col g8" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="lbl" style={{ marginBottom: 8 }}>Направление</legend>
          <div className="rw wrap g8">
            {shown.map((s) => <Chip key={s} on={state.spheres.includes(s)} onClick={() => set({ ...state, spheres: toggle(state.spheres, s) })}>{sphereNames[s]}</Chip>)}
            {!allSpheres ? <button type="button" className="chip" onClick={() => setAllSpheres(true)}>Ещё {spheres.length - 3}</button> : null}
          </div>
        </fieldset>
        <fieldset className="col g8" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="lbl" style={{ marginBottom: 8 }}>Предметы ЕГЭ</legend>
          <div className="rw wrap g8">
            {myExams.length ? <Chip on={myExams.every((s) => state.subjects.includes(s)) && state.subjects.length === myExams.length} onClick={() => set({ ...state, subjects: myExams })}>Мои экзамены</Chip> : null}
            {(['math', 'rus', 'phys', 'inf', 'chem', 'bio'] as SubjectId[]).map((s) => <Chip key={s} on={state.subjects.includes(s)} onClick={() => set({ ...state, subjects: toggle(state.subjects, s) })}>{subjectNames[s].replace(' (профиль)', '')}</Chip>)}
          </div>
        </fieldset>
        <div className="card col" style={{ padding: '0 16px' }}>
          <div className="swrow"><span className="b f1" id="f-b">Есть бюджетные места</span><button type="button" role="switch" aria-checked={state.budget} aria-labelledby="f-b" className={`sw ${state.budget ? 'on' : ''}`} onClick={() => set({ ...state, budget: !state.budget })} /></div>
          <hr className="hr" />
          <div className="swrow"><span className="b f1" id="f-d">Есть общежитие</span><button type="button" role="switch" aria-checked={state.dorm} aria-labelledby="f-d" className={`sw ${state.dorm ? 'on' : ''}`} onClick={() => set({ ...state, dorm: !state.dorm })} /></div>
        </div>
      </div>
      <div className="foot" style={{ position: 'static' }}>
        <button type="button" className="btn btn-p" onClick={onClose}>Показать {institutionsWord(count)}</button>
      </div>
    </Modal>
  )
}

export function Search() {
  const profile = useProfile()
  const hasPlace = Boolean(profile.cityId || profile.regionCode)
  const [params, setParams] = useSearchParams()
  const state = useMemo(() => readState(params, hasPlace), [params, hasPlace])
  const [text, setText] = useState(state.q)
  const deferred = useDeferredValue(text)
  const [open, setOpen] = useState(false)
  const effective: State = { ...state, q: deferred }
  const set = (next: State) => {
    const written = writeState(next, hasPlace)
    rememberFilters(written.toString())
    setParams(written, { replace: true })
  }

  const query = useInfiniteQuery({
    queryKey: ['institutions', profile.cityId, profile.regionCode, effective],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => institutionViews(profile, toFilters(effective), pageParam),
    getNextPageParam: (last, pages) => last.total > pages.flatMap((p) => p.items).length ? pages.length * 50 : undefined,
  })
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  const count = query.data?.pages[0]?.total ?? 0
  const city = getCity(profile.cityId)
  const region = getRegion(city?.regionCode ?? profile.regionCode)
  const active = activeCount(state)

  return (
    <>
      <main className="page col g12">
        <PageTitle>Поиск</PageTitle>
        <div className="inp">
          <Icon as={ISearch} className="mu" />
          <input
            type="search"
            aria-label="Вуз, колледж или профессия"
            placeholder="Вуз, колледж или профессия"
            value={text}
            maxLength={QUERY_MAX_LENGTH}
            onChange={(e) => { setText(e.target.value); set({ ...state, q: e.target.value }) }}
            style={{ flex: 1, border: 0, outline: 0, background: 'transparent', font: 'inherit', color: 'var(--tx)', minWidth: 0 }}
          />
          {text ? <button type="button" className="ib" style={{ width: 36, height: 36 }} aria-label="Очистить поиск" onClick={() => { setText(''); set({ ...state, q: '' }) }}><Icon as={IX} className="mu" /></button> : null}
        </div>

        {hasPlace ? (
          <div className="rw g8 scroll-x" role="group" aria-label="Где искать" style={{ paddingBottom: 2 }}>
            {scopeLabels.map((s) => <Chip key={s.id} on={state.scope === s.id} onClick={() => set({ ...state, scope: s.id })}>{s.label}</Chip>)}
          </div>
        ) : (
          <p className="sm mu">Город не указан — показываем всю Россию. <a href="/city?next=/search" className="lnk" style={{ minHeight: 0 }}>Указать город</a></p>
        )}

        <div className="rw sb g12">
          <p className="sm mu" role="status">{query.data ? institutionsWord(count) : 'Ищем…'}{region && state.scope === 'own' ? ` · ${region.name}` : ''}</p>
          <button type="button" className="btn btn-s btn-sm" onClick={() => setOpen(true)} aria-label={active ? `Фильтры, выбрано ${active}` : 'Фильтры'}>
            <Icon as={ISliders} />Фильтры{active ? <span className="cnt">{active}</span> : null}
          </button>
        </div>

        {query.isPending ? <LoadingList rows={4} /> : null}
        {query.isError ? <ErrorView onRetry={() => query.refetch()} /> : null}
        {query.data && count === 0 ? (
          <EmptyView
            title="Ничего не нашлось"
            text={`${state.scope === 'own' && region ? `В регионе «${region.name}» нет ` : 'Нет '}заведений по запросу${text ? ` «${text}»` : ''} с такими фильтрами.`}
          >
            {state.scope !== 'all' ? <button type="button" className="btn btn-p" onClick={() => set({ ...state, scope: state.scope === 'own' ? 'near' : 'all' })}>Искать в соседних регионах</button> : null}
            <button type="button" className="btn btn-o" onClick={() => { setText(''); setParams(new URLSearchParams(), { replace: true }) }}>Сбросить фильтры</button>
          </EmptyView>
        ) : null}
        {query.data && count > 0 ? (
          <div className="results" style={{ paddingBottom: 72 }}>
            {items.map((v) => <InstitutionCard key={v.institution.id} view={v} />)}
            {query.hasNextPage ? <button type="button" className="btn btn-o" onClick={() => query.fetchNextPage()}>Показать ещё</button> : null}
          </div>
        ) : null}
      </main>
      <CompareBar />
      <FiltersSheet open={open} onClose={() => setOpen(false)} state={state} set={set} count={count} />
    </>
  )
}
