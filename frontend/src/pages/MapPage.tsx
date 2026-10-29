import { useQuery } from '@tanstack/react-query'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCity, getRegion, institutionPoint, institutionViews, type InstitutionView } from '../data/api'
import { cluster } from '../lib/cluster'
import { programsWord } from '../lib/format'
import { distanceKm } from '../lib/geo'
import { useProfile } from '../state/profile'
import { InstitutionCard } from '../ui/Cards'
import { Icon } from '../ui/Icon'
import { IBed, ICap, IExt, IBuilding, IGlobe, IInfo, ILayers, IList, IMap, ISliders, IX } from '../ui/icons'
import { LoadingList, ErrorView, EmptyView } from '../ui/States'
import { CompareBar } from '../ui/CompareBar'
import { FiltersSheet, Chip, activeCount, recallFilters, rememberFilters, readState, scopeLabels, toFilters, writeState, type State } from './Search'

const TILES = import.meta.env.VITE_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const WORLD: [number, number] = [61, 90]

const iconSvg: Record<string, string> = {
  uni: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  col: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>',
}

function pinIcon(kind: 'uni' | 'col' | 'cluster', n: number, selected: boolean): L.DivIcon {
  const html =
    kind === 'cluster'
      ? `<span class="pin pin-k">${n}</span>`
      : `<span class="pin ${kind === 'uni' ? 'pin-u' : 'pin-c'} ${selected ? 'pin-sel' : ''}">${iconSvg[kind]}</span>`
  return L.divIcon({ html, className: 'pinicon', iconSize: [44, 44], iconAnchor: [22, 22] })
}

const isCollege = (v: InstitutionView) => v.institution.type === 'college' || v.institution.type === 'technikum'

function MapView({ views, selected, onSelect, center }: { views: InstitutionView[]; selected?: string; onSelect: (id?: string) => void; center?: [number, number] }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, { zoomControl: false, attributionControl: true }).setView(center ?? WORLD, center ? 10 : 4)
    L.control.zoom({ position: 'topright', zoomInTitle: 'Приблизить', zoomOutTitle: 'Отдалить' }).addTo(m)
    L.tileLayer(TILES, { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    m.on('zoomend moveend', () => setTick((t) => t + 1))
    map.current = m
    setTick(1)
    return () => {
      m.remove()
      map.current = null
    }
    // The map is created once; markers follow `views`, `selected` and the tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const m = map.current
    const group = layer.current
    if (!m || !group) return
    group.clearLayers()
    const pts = views
      .map((v) => ({ v, p: institutionPoint(v.institution) }))
      .filter((x): x is { v: InstitutionView; p: { lat: number; lon: number } } => x.p !== undefined)
      .map(({ v, p }) => ({ id: v.institution.id, v, p, px: m.latLngToContainerPoint([p.lat, p.lon]) }))
    const groups = cluster(pts.map((x) => ({ id: x.id, x: x.px.x, y: x.px.y })), 56)
    for (const c of groups) {
      const members = pts.filter((x) => c.ids.includes(x.id))
      if (members.length === 1) {
        const { v, p } = members[0]
        L.marker([p.lat, p.lon], { icon: pinIcon(isCollege(v) ? 'col' : 'uni', 1, selected === v.institution.id), keyboard: true, title: v.institution.name, alt: v.institution.name })
          .on('click', () => onSelect(v.institution.id))
          .addTo(group)
      } else {
        const lat = members.reduce((s, x) => s + x.p.lat, 0) / members.length
        const lon = members.reduce((s, x) => s + x.p.lon, 0) / members.length
        L.marker([lat, lon], { icon: pinIcon('cluster', members.length, false), keyboard: true, title: `Заведений рядом: ${members.length}`, alt: `Заведений рядом: ${members.length}` })
          .on('click', () => m.fitBounds(L.latLngBounds(members.map((x) => [x.p.lat, x.p.lon] as [number, number])), { padding: [60, 60], maxZoom: 15 }))
          .addTo(group)
      }
    }
  }, [views, selected, tick, onSelect])

  useEffect(() => {
    const m = map.current
    if (!m) return
    const pts = views.map((v) => institutionPoint(v.institution)).filter((p) => p !== undefined)
    if (center) m.setView(center, 10)
    else if (pts.length) m.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lon] as [number, number])), { padding: [40, 40], maxZoom: 10 })
    // Re-fit when the set of institutions changes, not on every marker refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [views.map((v) => v.institution.id).join(','), center?.join(',')])

  return <div ref={el} role="application" aria-label="Карта заведений" style={{ width: '100%', height: '100%' }} />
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
  const set = (next: State) => {
    const w = writeState(next, hasPlace)
    rememberFilters(w.toString())
    setParams(w, { replace: true })
  }

  const query = useQuery({
    queryKey: ['map', profile.cityId, profile.regionCode, state],
    queryFn: async () => institutionViews(profile, toFilters(state)),
  })
  const views = query.data ?? []
  const withPoint = views.filter((v) => institutionPoint(v.institution))
  const noPoint = views.filter((v) => !institutionPoint(v.institution))
  const city = getCity(profile.cityId)
  const region = getRegion(profile.regionCode)
  const center: [number, number] | undefined = city ? [city.lat, city.lon] : undefined
  void region
  const current = views.find((v) => v.institution.id === selected)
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
        <MapView views={withPoint} selected={selected} onSelect={setSelected} center={center} />
        {current ? (
          <section className="map-card col g12" aria-label={current.institution.name}>
            <div className="rw g12" style={{ alignItems: 'flex-start' }}>
              <span className="oic"><Icon as={current.institution.type === 'university' ? ICap : current.institution.type === 'branch' ? ILayers : IBuilding} size={24} /></span>
              <div className="col g4 f1">
                <h2 className="t3">{current.institution.name}</h2>
                <p className="xs mu">{current.city.name}{fromCentre !== undefined ? ` · ${fromCentre.toFixed(1).replace('.', ',')} км от центра` : ''}</p>
              </div>
              <button type="button" className="ib" aria-label="Закрыть карточку" onClick={() => setSelected(undefined)}><Icon as={IX} /></button>
            </div>
            <div className="rw wrap g6">
              {current.programs.length ? <span className="tag">{programsWord(current.programs.length)}</span> : null}
              {current.institution.dorm ? <span className="tag"><Icon as={IBed} />общежитие</span> : null}
              {current.budgetPlaces ? <span className="tag">{current.budgetPlaces} бюджетных</span> : null}
            </div>
            <div className="rw g8">
              <Link to={`/institution/${current.institution.id}`} className="btn btn-p f1">Подробнее</Link>
              <a href={current.institution.website} target="_blank" rel="noopener noreferrer" className="btn btn-s f1"><Icon as={IGlobe} />Сайт<Icon as={IExt} size={16} /></a>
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
