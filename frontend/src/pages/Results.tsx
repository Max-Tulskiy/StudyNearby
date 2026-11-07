import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCity, getRegion, recommend, relaxationCounts, type Order } from '../data/api'
import { subjectShort } from '../data/labels'
import { programsWord } from '../lib/format'
import { updateProfile, useProfile, type Relocate } from '../state/profile'
import { CompareBar } from '../ui/CompareBar'
import { ProgramCard } from '../ui/Cards'
import { ChanceExplainer } from '../ui/ChanceExplainer'
import { Icon } from '../ui/Icon'
import { IAlertC, ICheck, IHelp, IPin, ISliders, IX } from '../ui/icons'
import { Modal } from '../ui/Modal'
import { EmptyView, ErrorView, LoadingList } from '../ui/States'

const orders: { id: Order; label: string }[] = [
  { id: 'chance', label: 'По шансу' },
  { id: 'proximity', label: 'По близости' },
  { id: 'interest', label: 'По интересам' },
]

const scopes: { id: Relocate; label: string }[] = [
  { id: 'city', label: 'Мой город' },
  { id: 'region', label: 'Мой регион' },
  { id: 'near', label: 'Соседние регионы' },
  { id: 'all', label: 'Вся Россия' },
]

function placeLabel(relocate: Relocate, cityName?: string, regionName?: string) {
  const short = regionName?.replace('область', 'обл.')
  switch (relocate) {
    case 'city': return cityName ?? 'Мой город'
    case 'region': return short ?? 'Мой регион'
    case 'near': return cityName ? `${cityName} и соседи` : 'Мой регион и соседние'
    case 'all': return 'Вся Россия'
  }
}

function Tune({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = useProfile()
  const hasPlace = Boolean(p.cityId || p.regionCode)
  const set = (patch: Partial<typeof p.priorities>) => updateProfile({ priorities: { ...p.priorities, ...patch } })
  return (
    <Modal open={open} onClose={onClose} variant="sheet" label="Параметры подбора">
      <div className="sheet-head">
        <h2 className="t3">Параметры подбора</h2>
        <button type="button" className="ib" aria-label="Закрыть" onClick={onClose}><Icon as={IX} /></button>
      </div>
      <div className="sheet-body">
        {hasPlace ? (
          <div className="col g8">
            <p className="ov">Где искать</p>
            <div className="rw wrap g8">
              {scopes.filter((s) => (s.id === 'city' ? Boolean(p.cityId) : true)).map((s) => (
                <button key={s.id} type="button" aria-pressed={p.relocate === s.id} className={`chip ${p.relocate === s.id ? 'on' : ''}`} onClick={() => updateProfile({ relocate: s.id })}>
                  {p.relocate === s.id ? <Icon as={ICheck} size={16} /> : null}{s.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="card col" style={{ padding: '0 16px' }}>
          <div className="swrow"><span className="b f1" id="t-b">Только бюджетные места</span><button type="button" role="switch" aria-checked={p.priorities.budgetOnly} aria-labelledby="t-b" className={`sw ${p.priorities.budgetOnly ? 'on' : ''}`} onClick={() => set({ budgetOnly: !p.priorities.budgetOnly })} /></div>
          <hr className="hr" />
          <div className="swrow"><span className="b f1" id="t-d">Нужно общежитие</span><button type="button" role="switch" aria-checked={p.priorities.dorm} aria-labelledby="t-d" className={`sw ${p.priorities.dorm ? 'on' : ''}`} onClick={() => set({ dorm: !p.priorities.dorm })} /></div>
        </div>
        <Link to="/wizard" className="lnk">Изменить ответы анкеты</Link>
      </div>
      <div className="foot" style={{ position: 'static' }}><button type="button" className="btn btn-p" onClick={onClose}>Готово</button></div>
    </Modal>
  )
}

export function Results() {
  const profile = useProfile()
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order>('chance')
  const [tune, setTune] = useState(false)
  const [explain, setExplain] = useState(false)
  const city = getCity(profile.cityId)
  const region = getRegion(city?.regionCode ?? profile.regionCode)

  const query = useQuery({
    queryKey: ['recommend', profile, order],
    queryFn: async () => { const result = await recommend(profile, order); const relax = result.items.length ? { ownRegion: 0, nearRegions: 0, colleges: 0 } : await relaxationCounts(profile); return { result, relax } },
  })

  const missing = useMemo(
    () => (profile.exams.length === 0 && profile.certAvg === undefined),
    [profile.exams.length, profile.certAvg],
  )

  const summary = [
    city?.name ?? region?.name,
    ...profile.exams.filter((e) => e.score !== undefined).slice(0, 3).map((e) => `${subjectShort[e.subject][0].toUpperCase()}${subjectShort[e.subject].slice(1)} ${e.score}`),
  ].filter(Boolean)

  return (
    <>
      <header className="bar bar--title">
        <h1 className="ttl" style={{ fontSize: 22, fontWeight: 700 }}>Подбор</h1>
        <button type="button" className="ib" aria-label="Параметры подбора" onClick={() => setTune(true)}><Icon as={ISliders} size={24} /></button>
      </header>
      <main className="page col g12" style={{ paddingBottom: 96 }}>
        <div className="rw sb g12 wrap">
          <p className="b mu" role="status">
            {query.data ? `${programsWord(query.data.result.items.length)} · ${placeLabel(profile.relocate, city?.name, region?.name)}` : 'Подбираем…'}
          </p>
          <button type="button" className="lnk" onClick={() => setExplain(true)}><Icon as={IHelp} size={16} />Как мы считаем шанс</button>
        </div>

        <Link to="/wizard" className="card2 rw g8 wrap" style={{ textDecoration: 'none' }} aria-label="Изменить ответы анкеты">
          <Icon as={IPin} size={16} className="acc" />
          <span className="sm f1">Ты: {summary.join(' · ') || 'ответы не указаны'}</span>
          <span className="lnk" style={{ minHeight: 0 }}>изменить</span>
        </Link>

        {missing ? (
          <div className="card2 rw g12" style={{ alignItems: 'flex-start' }}>
            <Icon as={IAlertC} className="acc" />
            <p className="sm">Баллы не указаны, поэтому шанс не считаем. <Link to="/wizard" className="lnk" style={{ minHeight: 0 }}>Добавить баллы</Link></p>
          </div>
        ) : null}

        <div className="seg" role="group" aria-label="Порядок">
          {orders.map((o) => (
            <button key={o.id} type="button" className={order === o.id ? 'on' : ''} aria-pressed={order === o.id} onClick={() => setOrder(o.id)}>{o.label}</button>
          ))}
        </div>

        {query.isPending ? <LoadingList /> : null}
        {query.isError ? <ErrorView onRetry={() => query.refetch()} /> : null}
        {query.data && query.data.result.items.length === 0 ? (
          <EmptyView title="По этим условиям пусто" text="Попробуй расширить поиск — вот что можно добавить.">
            {query.data.relax.ownRegion > 0 && profile.relocate === 'city' ? (
              <button type="button" className="card rw g12" onClick={() => updateProfile({ relocate: 'region' })} style={{ textAlign: 'left', font: 'inherit', cursor: 'pointer' }}>
                <span className="b f1" style={{ fontWeight: 650 }}>Весь регион<br /><span className="acc sm">+{query.data.relax.ownRegion} программ</span></span>
              </button>
            ) : null}
            {profile.relocate !== 'near' && profile.relocate !== 'all' ? (
              <button type="button" className="card rw g12" onClick={() => updateProfile({ relocate: 'near' })} style={{ textAlign: 'left', font: 'inherit', cursor: 'pointer' }}>
                <span className="b f1" style={{ fontWeight: 650 }}>Добавить соседние регионы<br /><span className="acc sm">+{query.data.relax.nearRegions} программ</span></span>
              </button>
            ) : null}
            {profile.priorities.budgetOnly ? (
              <button type="button" className="card rw g12" onClick={() => updateProfile({ priorities: { ...profile.priorities, budgetOnly: false } })} style={{ textAlign: 'left', font: 'inherit', cursor: 'pointer' }}>
                <span className="b f1" style={{ fontWeight: 650 }}>Показать и платные места</span>
              </button>
            ) : null}
            <button type="button" className="lnk" onClick={() => navigate('/wizard')}>Изменить ответы анкеты</button>
          </EmptyView>
        ) : null}
        {query.data && query.data.result.items.length > 0 ? (
          <div className="results">
            {query.data.result.items.map((v) => <ProgramCard key={v.program.id} view={v} />)}
          </div>
        ) : null}
        {query.data ? <Link to="/wizard" className="lnk" style={{ alignSelf: 'center' }}>Изменить ответы анкеты</Link> : null}
      </main>
      <CompareBar />
      <Tune open={tune} onClose={() => setTune(false)} />
      <ChanceExplainer open={explain} onClose={() => setExplain(false)} />
    </>
  )
}
