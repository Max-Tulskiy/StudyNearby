import { useInfiniteQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCity, getRegion, institutionPoint, institutionViews, type InstitutionView } from '../data/api'
import { cluster } from '../lib/cluster'
import { programsWord } from '../lib/format'
import { distanceKm } from '../lib/geo'
import { fitView, toPixel, type Point } from '../lib/mercator'
import { loadYmaps, MAPS_KEY, type MapTheme, type YMap, type YMapEntity, type Ymaps3 } from '../lib/yandexMaps'
import { useProfile } from '../state/profile'
import { InstitutionCard } from '../ui/Cards'
import { Icon } from '../ui/Icon'
import { IBed, ICap, IExt, IBuilding, IGlobe, IInfo, ILayers, IList, IMap, IMinus, IPlus, ISliders, IX } from '../ui/icons'
import { LoadingList, ErrorView, EmptyView } from '../ui/States'
import { CompareBar } from '../ui/CompareBar'
import { FiltersSheet, Chip, activeCount, recallFilters, rememberFilters, readState, scopeLabels, toFilters, writeState, type State } from './Search'

const WORLD = { center: [90, 61] as [number, number], zoom: 3 }
const MAX_ZOOM = 17 // street level: institutions in different buildings split apart

const iconSvg: Record<string, string> = {
  uni: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  col: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>',
}

/** A pin is a button: it can be reached and pressed from the keyboard. */
function pinElement(kind: 'uni' | 'col' | 'cluster', n: number, selected: boolean, label: string, onPress: () => void): HTMLElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'ypin'
  button.setAttribute('aria-label', label)
  button.innerHTML =
    kind === 'cluster'
      ? `<span class="pin pin-k">${n}</span>`
      : `<span class="pin ${kind === 'uni' ? 'pin-u' : 'pin-c'} ${selected ? 'pin-sel' : ''}">${iconSvg[kind]}</span>`
  button.addEventListener('click', (event) => {
    event.stopPropagation()
    onPress()
  })
  return button
}

const isCollege = (v: InstitutionView) => v.institution.type === 'college' || v.institution.type === 'technikum'

function pageTheme(): MapTheme {
  const forced = document.documentElement.dataset.theme
  if (forced === 'dark' || forced === 'light') return forced
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

type Placed = { v: InstitutionView; p: Point }

function MapView({ views, selected, onSelect, onGroup, center }: { views: InstitutionView[]; selected?: string; onSelect: (id?: string) => void; onGroup: (ids: string[]) => void; center?: [number, number] }) {
  const el = useRef<HTMLDivElement>(null)
  const api = useRef<Ymaps3 | null>(null)
  const map = useRef<YMap | null>(null)
  const markers = useRef<YMapEntity[]>([])
  const view = useRef(WORLD)
  const [zoom, setZoom] = useState<number | undefined>()
  const [status, setStatus] = useState<'loading' | 'ready' | 'nokey' | 'error'>(MAPS_KEY ? 'loading' : 'nokey')

  const placed = useMemo(
    () =>
      views
        .map((v) => ({ v, p: institutionPoint(v.institution) }))
        .filter((x): x is Placed => x.p !== undefined),
    [views],
  )

  const move = (next: { center: [number, number]; zoom: number }, duration = 300) => {
    view.current = next
    map.current?.update({ location: { ...next, duration } })
    setZoom(next.zoom)
  }

  const fit = (points: Point[], maxZoom: number) => {
    const box = el.current
    if (!box || !points.length) return WORLD
    return fitView(points, box.clientWidth, box.clientHeight, 60, maxZoom)
  }

  useEffect(() => {
    if (!MAPS_KEY || !el.current) return
    let gone = false
    loadYmaps(MAPS_KEY)
      .then((ymaps) => {
        if (gone || !el.current) return
        const start = center ? { center: [center[1], center[0]] as [number, number], zoom: 10 } : fit(placed.map((x) => x.p), 10)
        const m = new ymaps.YMap(el.current, { location: start, theme: pageTheme() })
        m.addChild(new ymaps.YMapDefaultSchemeLayer({}))
        m.addChild(new ymaps.YMapDefaultFeaturesLayer({}))
        m.addChild(
          new ymaps.YMapListener({
            layer: 'any',
            onUpdate: ({ location, mapInAction }) => {
              view.current = { center: location.center, zoom: location.zoom }
              if (!mapInAction) setZoom(location.zoom)
            },
          }),
        )
        api.current = ymaps
        map.current = m
        view.current = start
        setZoom(start.zoom)
        setStatus('ready')
      })
      .catch((error: unknown) => {
        console.error('Yandex Maps:', error)
        if (!gone) setStatus('error')
      })
    const themes = new MutationObserver(() => map.current?.update({ theme: pageTheme() }))
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      gone = true
      themes.disconnect()
      map.current?.destroy()
      map.current = null
      markers.current = []
    }
    // The map is created once; markers follow `views`, `selected` and the zoom.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const ymaps = api.current
    const m = map.current
    if (!ymaps || !m || zoom === undefined) return
    for (const marker of markers.current) m.removeChild(marker)
    markers.current = []
    const pts = placed.map((x) => ({ ...x, id: x.v.institution.id, px: toPixel(x.p, zoom) }))
    const groups = cluster(pts.map((x) => ({ id: x.id, x: x.px.x, y: x.px.y })), 56)
    for (const c of groups) {
      const members = pts.filter((x) => c.ids.includes(x.id))
      let marker: YMapEntity
      if (members.length === 1) {
        const { v, p } = members[0]
        const element = pinElement(isCollege(v) ? 'col' : 'uni', 1, selected === v.institution.id, v.institution.name, () => onSelect(v.institution.id))
        marker = new ymaps.YMapMarker({ coordinates: [p.lon, p.lat], zIndex: selected === v.institution.id ? 2 : 1 }, element)
      } else {
        const lat = members.reduce((s, x) => s + x.p.lat, 0) / members.length
        const lon = members.reduce((s, x) => s + x.p.lon, 0) / members.length
        const label = `Заведений рядом: ${members.length}`
        const element = pinElement('cluster', members.length, false, label, () => {
          const target = fit(members.map((x) => x.p), MAX_ZOOM)
          // Institutions in one building never split however close we zoom: list them instead.
          const apart = cluster(members.map((x) => ({ id: x.id, ...toPixel(x.p, target.zoom) })), 56).length > 1
          if (apart && target.zoom > view.current.zoom) move(target)
          else onGroup(members.map((x) => x.id))
        })
        marker = new ymaps.YMapMarker({ coordinates: [lon, lat], zIndex: 1 }, element)
      }
      m.addChild(marker)
      markers.current.push(marker)
    }
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [placed, selected, zoom, onSelect, onGroup, status])

  useEffect(() => {
    if (status !== 'ready') return
    // The map is outside React: moving it also sets the zoom the markers are grouped by.
    // oxlint-disable-next-line react/set-state-in-effect
    if (center) move({ center: [center[1], center[0]], zoom: 10 }, 0)
    else if (placed.length) move(fit(placed.map((x) => x.p), 10), 0)
    // Re-fit when the set of institutions changes, not on every marker refresh.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [views.map((v) => v.institution.id).join(','), center?.join(','), status])

  const step = (delta: number) => move({ ...view.current, zoom: Math.max(2, Math.min(18, view.current.zoom + delta)) }, 200)

  return (
    <div role="application" aria-label="Карта заведений" className="ymap-wrap">
      <div ref={el} className="ymap" />
      {status === 'ready' ? (
        <div className="map-zoom col">
          <button type="button" className="ib" aria-label="Приблизить" onClick={() => step(1)}><Icon as={IPlus} /></button>
          <button type="button" className="ib" aria-label="Отдалить" onClick={() => step(-1)}><Icon as={IMinus} /></button>
        </div>
      ) : null}
      {status === 'nokey' || status === 'error' ? (
        <div className="map-off col g8">
          <Icon as={IMap} size={24} className="mu" />
          <p className="sm">{status === 'nokey' ? 'Карта не подключена: нет ключа Яндекс Карт.' : 'Карта не загрузилась: нет соединения с Яндекс Картами или ключ не подходит для этого адреса.'}</p>
          <p className="xs mu">Заведения можно посмотреть списком.</p>
        </div>
      ) : null}
    </div>
  )
}

export default function MapPage() {
  const profile = useProfile()
  const hasPlace = Boolean(profile.cityId || profile.regionCode)
  const [params, setParams] = useSearchParams()
  const initial = useMemo(() => (params.toString() ? params : new URLSearchParams(recallFilters())), [params])
  const state = useMemo(() => readState(initial, hasPlace), [initial, hasPlace])
  const [mode, setMode] = useState<'map' | 'list'>('map')
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<string | undefined>()
  const [group, setGroup] = useState<string[] | undefined>()
  const select = useCallback((id?: string) => { setGroup(undefined); setSelected(id) }, [])
  const showGroup = useCallback((ids: string[]) => { setSelected(undefined); setGroup(ids) }, [])
  const set = (next: State) => {
    const w = writeState(next, hasPlace)
    rememberFilters(w.toString())
    setParams(w, { replace: true })
  }

  const query = useInfiniteQuery({
    queryKey: ['map', profile.cityId, profile.regionCode, state], initialPageParam: 0,
    queryFn: ({ pageParam }) => institutionViews(profile, toFilters(state), pageParam),
    getNextPageParam: (last, pages) => last.total > pages.flatMap((p) => p.items).length ? pages.length * 50 : undefined,
  })
  const views = query.data?.pages.flatMap((p) => p.items) ?? []
  const withPoint = views.filter((v) => institutionPoint(v.institution))
  const noPoint = views.filter((v) => !institutionPoint(v.institution))
  const city = getCity(profile.cityId)
  const region = getRegion(profile.regionCode)
  const center: [number, number] | undefined = city ? [city.lat, city.lon] : undefined
  void region
  const current = views.find((v) => v.institution.id === selected)
  const grouped = group ? views.filter((v) => group.includes(v.institution.id)) : []
  const fromCentre = current && city ? distanceKm(city, institutionPoint(current.institution)) : undefined
  const active = activeCount(state)

  const top = (
    <div className="map-top">
      <div className="seg" role="group" aria-label="Вид">
        <button type="button" className={mode === 'map' ? 'on' : ''} aria-pressed={mode === 'map'} onClick={() => setMode('map')}><Icon as={IMap} />Карта</button>
        <button type="button" className={mode === 'list' ? 'on' : ''} aria-pressed={mode === 'list'} onClick={() => setMode('list')}><Icon as={IList} />Список</button>
      </div>
      <button type="button" className="ib" aria-label={active ? `Фильтры, выбрано ${active}` : 'Фильтры'} onClick={() => setOpen(true)}><Icon as={ISliders} /></button>
    </div>
  )

  if (mode === 'list') {
    return (
      <>
        <main className="page col g12">
          <div className="rw g8" style={{ paddingTop: 8 }}>
            <div className="seg f1" role="group" aria-label="Вид">
              <button type="button" onClick={() => setMode('map')} aria-pressed={false}><Icon as={IMap} />Карта</button>
              <button type="button" className="on" aria-pressed><Icon as={IList} />Список</button>
            </div>
            <button type="button" className="ib ib-s" aria-label="Фильтры" onClick={() => setOpen(true)}><Icon as={ISliders} /></button>
          </div>
          {hasPlace ? (
            <div className="rw g8 scroll-x" role="group" aria-label="Где искать">
              {scopeLabels.map((s) => <Chip key={s.id} on={state.scope === s.id} onClick={() => set({ ...state, scope: s.id })}>{s.label}</Chip>)}
            </div>
          ) : null}
          {query.isPending ? <LoadingList /> : null}
          {query.isError ? <ErrorView onRetry={() => query.refetch()} /> : null}
          {query.data && views.length === 0 ? <EmptyView title="Ничего не нашлось" text="Измени фильтры или расширь область поиска." /> : null}
          {withPoint.length ? <p className="ov">Ближе к тебе — выше</p> : null}
          <div className="results">{withPoint.map((v) => <InstitutionCard key={v.institution.id} view={v} />)}</div>
          {query.hasNextPage ? <button type="button" className="btn btn-o" onClick={() => query.fetchNextPage()}>Показать ещё</button> : null}
          {noPoint.length ? (
            <>
              <p className="ov" style={{ marginTop: 8 }}>Без точки на карте · {noPoint.length}</p>
              <div className="results">{noPoint.map((v) => <InstitutionCard key={v.institution.id} view={v} />)}</div>
            </>
          ) : null}
        </main>
        <CompareBar />
        <FiltersSheet open={open} onClose={() => setOpen(false)} state={state} set={set} count={views.length} />
      </>
    )
  }

  return (
    <>
      <div className="mapwrap">
        {top}
        {query.isError ? <ErrorView onRetry={() => query.refetch()} /> : null}
        <MapView views={withPoint} selected={selected} onSelect={select} onGroup={showGroup} center={center} />
        {grouped.length ? (
          <section className="map-card col g8" aria-label="Заведения по одному адресу">
            <div className="rw g12">
              <h2 className="t3 f1">По этому адресу {grouped.length} {grouped.length < 5 ? 'заведения' : 'заведений'}</h2>
              <button type="button" className="ib" aria-label="Закрыть список" onClick={() => setGroup(undefined)}><Icon as={IX} /></button>
            </div>
            {grouped.map((v) => (
              <button key={v.institution.id} type="button" className="btn btn-s" style={{ justifyContent: 'flex-start', whiteSpace: 'normal', textAlign: 'left', height: 'auto', padding: '10px 16px' }} onClick={() => select(v.institution.id)}>
                <Icon as={v.institution.type === 'university' ? ICap : v.institution.type === 'branch' ? ILayers : IBuilding} />
                <span className="f1">{v.institution.shortName || v.institution.name}</span>
              </button>
            ))}
          </section>
        ) : current ? (
          <section className="map-card col g12" aria-label={current.institution.name}>
            <div className="rw g12" style={{ alignItems: 'flex-start' }}>
              <span className="oic"><Icon as={current.institution.type === 'university' ? ICap : current.institution.type === 'branch' ? ILayers : IBuilding} size={24} /></span>
              <div className="col g4 f1">
                <h2 className="t3">{current.institution.name}</h2>
                <p className="xs mu">{current.city.name}{fromCentre !== undefined ? ` · ${fromCentre.toFixed(1).replace('.', ',')} км от центра` : ''}</p>
              </div>
              <button type="button" className="ib" aria-label="Закрыть карточку" onClick={() => select(undefined)}><Icon as={IX} /></button>
            </div>
            <div className="rw wrap g6">
              {current.programCount ? <span className="tag">{programsWord(current.programCount)}</span> : null}
              {current.institution.dorm ? <span className="tag"><Icon as={IBed} />общежитие</span> : null}
              {current.budgetPlaces ? <span className="tag">{current.budgetPlaces} бюджетных</span> : null}
            </div>
            <div className="rw g8">
              <Link to={`/institution/${current.institution.id}`} className="btn btn-p f1">Подробнее</Link>
              {current.institution.website ? <a href={current.institution.website} target="_blank" rel="noopener noreferrer" className="btn btn-s f1"><Icon as={IGlobe} />Сайт<Icon as={IExt} size={16} /></a> : null}
            </div>
          </section>
        ) : noPoint.length > 0 ? (
          <div className="map-note rw g12">
            <Icon as={IInfo} className="mu" />
            <p className="sm f1"><b>{noPoint.length} без точки на карте</b> — нет точного адреса</p>
            <button type="button" className="lnk" onClick={() => setMode('list')}>Список</button>
          </div>
        ) : null}
      </div>
      <FiltersSheet open={open} onClose={() => setOpen(false)} state={state} set={set} count={views.length} />
    </>
  )
}
