import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { approxCityByNetwork, cityStats, getCity, getRegion, nearestCity, searchCities } from '../data/api'
import { regionMap } from '../data/api'
import { useQuery } from '@tanstack/react-query'
import type { City } from '../data/types'
import { institutionsWord } from '../lib/format'
import { updateProfile, useProfile } from '../state/profile'
import { Icon } from '../ui/Icon'
import { IAlertC, ICheck, ILocate, ILock, IPin, ISearch, IX } from '../ui/icons'
import { TopBar } from '../ui/TopBar'
import { ErrorView } from '../ui/States'

type Mode = 'ask' | 'manual' | 'confirm'

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase().replace(/ё/g, 'е')
  const t = text.toLowerCase().replace(/ё/g, 'е')
  if (q && t.startsWith(q)) {
    return (<><b>{text.slice(0, q.length)}</b>{text.slice(q.length)}</>)
  }
  return <>{text}</>
}

function Manual({ onPick, onRegion }: { onPick: (c: City) => void; onRegion: (code: string) => void }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const [regionList, setRegionList] = useState(false)
  const listId = useId()
  const cityQuery = useQuery({ queryKey: ['cities', query], queryFn: () => searchCities(query), enabled: true })
  const found = query.trim() ? cityQuery.data ?? [] : []
  const popular = query.trim() ? [] : cityQuery.data ?? []
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, found.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter' && found[index]) { e.preventDefault(); onPick(found[index]) }
  }

  return (
    <div className="col g16">
      <div className="fld">
        <label className="lbl" htmlFor="city-input">Город или посёлок</label>
        <div className="inp foc" style={{ position: 'relative' }}>
          <Icon as={ISearch} className="mu" />
          <input
            ref={ref}
            id="city-input"
            role="combobox"
            aria-expanded={found.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={found[index] ? `${listId}-${found[index].id}` : undefined}
            autoComplete="off"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setIndex(0) }}
            onKeyDown={onKey}
            placeholder="Например, Калуга"
            style={{ flex: 1, border: 0, outline: 0, background: 'transparent', font: 'inherit', fontSize: 16, color: 'var(--tx)', minWidth: 0 }}
          />
          {query ? (
            <button type="button" className="ib" style={{ width: 36, height: 36 }} aria-label="Очистить" onClick={() => { setQuery(''); ref.current?.focus() }}>
              <Icon as={IX} className="mu" />
            </button>
          ) : null}
        </div>
      </div>

      {query && found.length > 0 ? (
        <div className="sug" role="listbox" id={listId} aria-label="Подходящие города">
          {found.map((c, i) => (
            <button
              key={c.id}
              id={`${listId}-${c.id}`}
              type="button"
              role="option"
              aria-selected={i === index}
              className={i === index ? 'hl' : ''}
              onClick={() => onPick(c)}
            >
              <span className="b"><Highlight text={c.name} query={query} /></span>
              <span className="xs mu">{c.regionName}</span>
            </button>
          ))}
        </div>
      ) : null}
      {cityQuery.isError ? <ErrorView onRetry={() => cityQuery.refetch()} /> : null}
      {query && !cityQuery.isPending && !cityQuery.isError && found.length === 0 ? (
        <p className="b mu" role="status">Такого города нет в списке. Можно выбрать только регион.</p>
      ) : null}

      {!query ? (
        <div className="col g8">
          <p className="ov">Часто выбирают рядом</p>
          <div className="rw wrap g8">
            {popular.map((c) => <button key={c.id} type="button" className="chip" onClick={() => onPick(c)}>{c.name}</button>)}
          </div>
        </div>
      ) : null}

      <div className="col g8">
        <button type="button" className="lnk" onClick={() => setRegionList((v) => !v)} aria-expanded={regionList}>
          Нет моего города — выбрать только регион
        </button>
        {regionList ? (
          <div className="rw wrap g8">
            {[...regionMap.values()].map((r) => <button key={r.code} type="button" className="chip" onClick={() => onRegion(r.code)}>{r.name}</button>)}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function CityPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const profile = useProfile()
  const next = params.get('next') ?? '/'
  const [mode, setMode] = useState<Mode>(params.get('edit') && profile.cityId ? 'confirm' : 'ask')
  const [candidate, setCandidate] = useState<{ city: City; approx: boolean } | undefined>(
    params.get('edit') && profile.cityId ? { city: getCity(profile.cityId)!, approx: Boolean(profile.cityApprox) } : undefined,
  )
  const [note, setNote] = useState<string | undefined>()
  const [busy, setBusy] = useState(false)

  function finish(city: City, approx: boolean) {
    updateProfile({ cityId: city.id, regionCode: undefined, cityApprox: approx, cityConfirmed: !approx, citySkipped: false })
    navigate(next, { replace: true })
  }

  function fallbackToNetwork(reason: string) {
    // The approximate lookup uses an offline database; the address is never stored.
    const city = approxCityByNetwork()
    setBusy(false)
    if (city) {
      setNote(reason)
      setCandidate({ city, approx: true })
      setMode('confirm')
    } else {
      setNote(`${reason} Выбери город вручную.`)
      setMode('manual')
    }
  }

  function detect() {
    setBusy(true)
    if (!('geolocation' in navigator)) return fallbackToNetwork('Браузер не умеет определять место.')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Coordinates live only in this callback: converted to a city and dropped.
        void nearestCity(pos.coords.latitude, pos.coords.longitude).then((city) => { setBusy(false); setCandidate({ city, approx: false }); setMode('confirm') }).catch(() => fallbackToNetwork('Не нашли город рядом с тобой.'))
      },
      () => fallbackToNetwork('Без доступа к геопозиции определим город примерно.'),
      { timeout: 8000, maximumAge: 0 },
    )
  }

  if (mode === 'manual') {
    return (
      <>
        <TopBar title="Выбери город" backTo="/city" />
        <main className="scr col g16">
          {note ? <p className="b mu" role="status">{note}</p> : null}
          <Manual
            onPick={(c) => { setCandidate({ city: c, approx: false }); setMode('confirm') }}
            onRegion={(code) => {
              updateProfile({ regionCode: code, cityId: undefined, cityApprox: false, cityConfirmed: true, citySkipped: false })
              navigate(next, { replace: true })
            }}
          />
        </main>
      </>
    )
  }

  if (mode === 'confirm' && candidate) {
    const { city, approx } = candidate
    return <CityConfirmation city={city} approx={approx} note={note} setMode={setMode} finish={finish} />
  }


  return (
    <>
      <TopBar title="Твой город" backTo="/" />
      <main className="scr col g16">
        <h2 className="t1">Где ты живёшь?</h2>
        <p className="b mu">Так мы покажем вузы и колледжи рядом. Город можно поменять в любой момент.</p>
        <section className="card2 rw g12" style={{ alignItems: 'flex-start' }}>
          <Icon as={ILock} className="acc" />
          <div className="col g4">
            <h3 className="t3" style={{ fontSize: 14 }}>Геопозиция — только по кнопке</h3>
            <p className="sm mu">Мы спросим разрешение, когда нажмёшь «Определить». Узнаем по ней город и сразу забудем координаты: они нигде не сохраняются.</p>
          </div>
        </section>
        <div className="col g8">
          <button type="button" className="btn btn-p w100" onClick={detect} disabled={busy}>
            <Icon as={ILocate} />{busy ? 'Определяем…' : 'Определить автоматически'}
          </button>
          <button type="button" className="btn btn-o w100" onClick={() => setMode('manual')}>
            <Icon as={ISearch} />Выбрать город вручную
          </button>
        </div>
        <div className="col g8" style={{ alignItems: 'center' }}>
          <button
            type="button"
            className="lnk"
            onClick={() => { updateProfile({ citySkipped: true }); navigate(next === '/city' ? '/' : next, { replace: true }) }}
          >
            Пропустить
          </button>
          <p className="xs mu" style={{ textAlign: 'center' }}>Без города покажем программы по всей России</p>
        </div>
        {note ? <p className="sm mu rw g6" role="status"><Icon as={IAlertC} size={16} />{note}</p> : null}
      </main>
    </>
  )
}

function CityConfirmation({ city, approx, note, setMode, finish }: { city: City; approx: boolean; note?: string; setMode: (mode: Mode) => void; finish: (city: City, approx: boolean) => void }) {
  const statsQuery = useQuery({ queryKey: ['city-stats', city.id], queryFn: () => cityStats(city.id) })
  const stats = statsQuery.data
  const region = getRegion(city.regionCode)
    return (
      <>
        <TopBar title="Твой город" backTo="/city" />
        <main className="scr col g16">
          <h2 className="t1">Это твой город?</h2>
          <section className="card col g12" aria-label="Найденный город">
            <div className="rw g12" style={{ alignItems: 'flex-start' }}>
              <span className="oic"><Icon as={IPin} /></span>
              <div className="col g4 f1">
                <p className="ov">Твой город</p>
                <p className="t3">{city.name}, {region?.name}</p>
              </div>
              <button type="button" className="lnk" onClick={() => setMode('manual')}>изменить</button>
            </div>
            {approx ? (
              <div className="card2 rw g12" style={{ alignItems: 'flex-start' }}>
                <span className="tag" style={{ background: 'var(--sf)' }}>примерно</span>
                <p className="xs mu">
                  {note ?? 'Определили неточно — по сети, а не по GPS.'} Если ты в другом месте, выбери город вручную.
                </p>
              </div>
            ) : null}
          </section>
          {statsQuery.isError ? <ErrorView onRetry={() => statsQuery.refetch()} /> : null}
          <section className="card col g8" aria-label="Что рядом">
            <h3 className="t3" style={{ fontSize: 14 }}>Что рядом с городом {city.name}</h3>
            <div className="rw sb"><span className="b">В городе</span><b className="b num">{stats ? institutionsWord(stats.inCity) : '…'}</b></div>
            <div className="rw sb"><span className="b">В регионе</span><b className="b num">{stats?.inRegion ?? '…'}</b></div>
            <div className="rw sb"><span className="b">В соседних регионах и рядом</span><b className="b num">{stats?.inNear ?? '…'}</b></div>
          </section>
          <p className="xs mu rw g6"><Icon as={ICheck} size={16} />Координаты уже удалены. Сохранили только название города — в твоём браузере.</p>
        </main>
        <div className="foot">
          <button type="button" className="btn btn-o" onClick={() => setMode('manual')}>Изменить</button>
          <button type="button" className="btn btn-p" onClick={() => finish(city, approx)}>Всё верно</button>
        </div>
      </>
    )
}
