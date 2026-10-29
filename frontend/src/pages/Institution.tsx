import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { getCity, getInstitution, getRegion, programView, programsOf } from '../data/api'
import { institutionTypeNames } from '../data/labels'
import { isStale, longDate, placesWord, programsWord, shortDate } from '../lib/format'
import { tierLabel } from '../lib/geo'
import { proximityTier } from '../lib/geo'
import { regionMap } from '../data/api'
import { useProfile } from '../state/profile'
import { ChanceBadge, Disclaimer } from '../ui/ChanceBadge'
import { LocationTag } from '../ui/Cards'
import { Icon } from '../ui/Icon'
import { IAlert, IBed, IBuilding, ICalendar, ICap, ICheck, IExt, IGlobe, ILayers, IRight, IShare, IShield } from '../ui/icons'
import { TopBar } from '../ui/TopBar'
import { useToast } from '../ui/Toast'
import { shareLink } from '../ui/share'

export function InstitutionPage() {
  const { id } = useParams()
  const profile = useProfile()
  const toast = useToast()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const institution = id ? getInstitution(id) : undefined
  if (!institution) return <Navigate to="/search" replace />
  const city = getCity(institution.cityId)!
  const user = getCity(profile.cityId)
  const region = getRegion(city.regionCode)
  const tier = proximityTier(user?.regionCode ?? profile.regionCode, city.regionCode, regionMap)
  const programs = programsOf(institution.id).map((p) => programView(p, profile))
  const typeIcon = institution.type === 'university' ? ICap : institution.type === 'branch' ? ILayers : IBuilding
  const upcoming = institution.openDays.filter((d) => d.date >= today)
  void tierLabel

  return (
    <>
      <TopBar
        title={institutionTypeNames[institution.type]}
        heading={false}
        backTo="/search"
        actions={
          <button type="button" className="ib" aria-label="Поделиться" onClick={async () => { if ((await shareLink(institution.name)) === 'copied') toast('Ссылка скопирована') }}>
            <Icon as={IShare} size={24} />
          </button>
        }
      />
      <main className="page col g16" style={{ maxWidth: 760 }}>
        <div className="col g8">
          <span className="tag tag-a" style={{ alignSelf: 'flex-start' }}><Icon as={typeIcon} />{institutionTypeNames[institution.type]}</span>
          <h1 className="t1">{institution.name}</h1>
          <div className="rw wrap g6">
            <LocationTag city={city.name} tier={tier} sameCity={user?.id === city.id} />
            {institution.accredited ? <span className="tag"><Icon as={IShield} />Аккредитация действует</span> : null}
          </div>
          <p className="sm mu">{city.name}, {region?.name}. {institution.address}</p>
        </div>

        <section className="card col" style={{ padding: '4px 16px' }} aria-label="Сведения">
          <a href={institution.website} target="_blank" rel="noopener noreferrer" className="rw g12" style={{ minHeight: 56, textDecoration: 'none' }}>
            <Icon as={IGlobe} className="acc" />
            <span className="b f1" style={{ fontWeight: 650 }}>{institution.type === 'college' || institution.type === 'technikum' ? 'Сайт колледжа' : 'Сайт приёмной комиссии'}</span>
            <Icon as={IExt} className="mu" />
          </a>
          <hr className="hr" />
          <div className="rw g12" style={{ minHeight: 56 }}>
            <Icon as={IBed} className="acc" />
            <span className="b f1">Общежитие</span>
            <span className="b" style={{ fontWeight: 650 }}>{institution.dorm ? 'Есть' : institution.detail === 'basic' ? 'Нет данных' : 'Нет'}</span>
          </div>
          {institution.parentName ? (
            <>
              <hr className="hr" />
              <div className="rw g12" style={{ minHeight: 56 }}>
                <Icon as={ICap} className="acc" />
                <span className="b f1">Головной вуз</span>
                <span className="b" style={{ fontWeight: 650 }}>{institution.parentName}</span>
              </div>
            </>
          ) : null}
        </section>

        {upcoming.length > 0 ? (
          <section className="col g8" aria-labelledby="od">
            <h2 id="od" className="t2">Дни открытых дверей</h2>
            <div className="rw wrap g8">
              {upcoming.map((d) => <span key={d.date} className="tag" style={{ height: 36, fontSize: 14 }}><Icon as={ICalendar} />{shortDate(d.date)}</span>)}
            </div>
          </section>
        ) : null}

        {institution.detail === 'full' && programs.length > 0 ? (
          <section className="col g12" aria-labelledby="progs">
            <h2 id="progs" className="t2">Программы · {programs.length}</h2>
            <div className="col g8">
              {programs.map((v) => (
                <Link key={v.program.id} to={`/program/${v.program.id}`} className="card col g8" style={{ textDecoration: 'none' }}>
                  <div className="rw g12">
                    <span className="col g4 f1"><span className="t3" style={{ fontSize: 15.5 }}>{v.program.name}</span><span className="sm mu num">{v.program.code}{v.budgetPlaces > 0 ? ` · ${placesWord(v.budgetPlaces)}` : ''}</span></span>
                    <Icon as={IRight} className="mu" />
                  </div>
                  {v.chance ? <div><ChanceBadge chance={v.chance} /></div> : null}
                </Link>
              ))}
            </div>
            {programs.some((v) => v.chance) ? <Disclaimer /> : null}
          </section>
        ) : (
          <section className="col g12" aria-label="Данных пока нет">
            <div className="card col g12">
              <div className="rw g8"><Icon as={IAlert} className="acc" /><h2 className="t3">Подробные данные пока не собраны</h2></div>
              <p className="b mu">Мы знаем, что {institution.type === 'college' || institution.type === 'technikum' ? 'колледж' : 'вуз'} есть, но ещё не собрали список программ и баллы. Загляни на сайт или вернись позже.</p>
              <a href={institution.website} target="_blank" rel="noopener noreferrer" className="btn btn-p w100">Открыть сайт<Icon as={IExt} size={16} /></a>
            </div>
            {institution.knownDirections?.length ? (
              <div className="col g8">
                <h2 className="t3">Известные направления</h2>
                <div className="rw wrap g8">{institution.knownDirections.map((d) => <span key={d} className="tag" style={{ height: 36, fontSize: 14 }}>{d}</span>)}</div>
                <p className="xs mu">Из открытых источников, без баллов и мест.</p>
              </div>
            ) : null}
          </section>
        )}

        <section className="card2 col g8" aria-label="Источник данных">
          <div className="rw sb g8 wrap">
            <span className="tag">{institution.source.status === 'reviewed' ? <><Icon as={ICheck} />Проверено вручную</> : 'Собрано автоматически'}</span>
            <span className="xs mu">Данные на {longDate(institution.source.retrievedAt)}</span>
          </div>
          {isStale(institution.source.retrievedAt) ? <p className="sm rw g6"><Icon as={IAlert} size={16} />Данные могли устареть</p> : null}
          <p className="xs mu">{programsWord(programs.length)} в нашей базе. Сверяй важное с официальным сайтом.</p>
        </section>
      </main>
    </>
  )
}
