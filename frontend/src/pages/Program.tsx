import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ErrorView, LoadingList } from '../ui/States'
import { Link, Navigate, useParams } from 'react-router-dom'
import { getProgram, programView } from '../data/api'
import { formNames, levelNames, subjectNames, subjectShort } from '../data/labels'
import { estimateChance, yearsWouldPass } from '../lib/chance'
import { isStale, longDate, num, placesWord, rub, totalPlacesWord } from '../lib/format'
import { achievementPoints, scoresFromProfile, useProfile } from '../state/profile'
import { ChanceBadge, Disclaimer, chanceNote } from '../ui/ChanceBadge'
import { ChanceExplainer } from '../ui/ChanceExplainer'
import { CompareButton, LocationTag } from '../ui/Cards'
import { HistoryChart } from '../ui/Charts'
import { Icon } from '../ui/Icon'
import { IAlert, IBed, ICap, ICheck, IClock, IExt, IHelp, IShare, IWallet, IX } from '../ui/icons'
import { TopBar } from '../ui/TopBar'
import { useToast } from '../ui/Toast'
import { shareLink } from '../ui/share'
import { getCity } from '../data/api'

const yearsText = (years: number[]) => {
  if (years.length === 0) return ''
  if (years.length === 1) return String(years[0])
  const consecutive = years.every((y, i) => i === 0 || y === years[i - 1] + 1)
  return consecutive ? `${years[0]}–${years[years.length - 1]}` : years.join(', ')
}

export function ProgramPage() {
  const { id } = useParams()
  const profile = useProfile()
  const toast = useToast()
  const [explain, setExplain] = useState(false)
  const query = useQuery({ queryKey: ['program', id], queryFn: () => getProgram(id!), enabled: Boolean(id) })
  if (query.isPending) return <main className="page"><LoadingList /></main>
  if (query.isError) return <main className="page"><ErrorView onRetry={() => query.refetch()} /></main>
  const { program, institution: fetchedInstitution, city: fetchedCity } = query.data
  if (!fetchedCity) return <Navigate to="/" replace />
  const view = programView(program, profile, fetchedInstitution, fetchedCity)
  const { institution, city, tier } = view
  const isCert = program.groups.length === 0
  const scores = scoresFromProfile(profile)
  const points = achievementPoints(profile.achievements)
  const chance = view.chance ?? estimateChance(program, scores, points, profile.certAvg)
  const student = isCert ? profile.certAvg : view.studentSum
  const would = student !== undefined && program.history.length >= 2 ? yearsWouldPass(program.history, student) : undefined
  const last = [...program.history].sort((a, b) => b.year - a.year)[0]
  const showChance = Object.keys(scores).length > 0 || profile.certAvg !== undefined
  const user = getCity(profile.cityId)

  return (
    <>
      <TopBar
        title={`${program.code} · ${levelNames[program.level]}`}
        heading={false}
        backTo="/"
        actions={
          <button type="button" className="ib" aria-label="Поделиться" onClick={async () => { if ((await shareLink(program.name)) === 'copied') toast('Ссылка скопирована') }}>
            <Icon as={IShare} size={24} />
          </button>
        }
      />
      <main className="page col g16" style={{ maxWidth: 760 }}>
        <div className="col g8">
          <h1 className="t1">{program.name}</h1>
          <Link to={`/institution/${institution.id}`} className="lnk" style={{ alignSelf: 'flex-start', textAlign: 'left' }}>{institution.name}</Link>
          <div className="rw wrap g6">
            <LocationTag city={city.name} tier={tier} sameCity={user?.id === city.id} placed={user !== undefined} />
            {last && (last.places ?? 0) > 0 ? <span className="tag">{placesWord(last.places!)}</span> : null}
            {last?.places == null && last?.totalPlaces != null ? <span className="tag">{totalPlacesWord(last.totalPlaces)}</span> : null}
          </div>
        </div>

        {showChance ? (
          <section className="card col g12" aria-label="Шанс поступления">
            <div className="rw sb g8 wrap">
              <ChanceBadge chance={chance} />
              {'percent' in chance && program.history.length >= 2 ? <span className="sm mu">около {chance.percent}%</span> : null}
            </div>
            {student !== undefined && would && (chance.kind === 'high' || chance.kind === 'medium' || chance.kind === 'low') ? (
              <p className="b">
                {isCert ? 'Твой аттестат' : 'Твоя сумма'} <b>{isCert ? num(student) : student}</b>.{' '}
                {would.passed.length ? `Её хватило бы в ${yearsText(would.passed)} ${would.passed.length > 1 ? 'годах' : 'году'}` : 'Её не хватило бы ни в один из прошлых годов'}
                {would.passed.length && would.failed.length ? `, но не в ${yearsText(would.failed)}` : ''}.
              </p>
            ) : null}
            {chanceNote(chance) ? <p className="b">{chanceNote(chance)}</p> : null}
            <Disclaimer />
            <button type="button" className="lnk" style={{ alignSelf: 'flex-start' }} onClick={() => setExplain(true)}><Icon as={IHelp} size={16} />Как мы это считаем</button>
          </section>
        ) : (
          <section className="card2 rw g12" style={{ alignItems: 'flex-start' }}>
            <Icon as={IAlert} className="acc" />
            <p className="sm">Чтобы увидеть шанс, <Link to="/wizard" className="lnk" style={{ minHeight: 0 }}>добавь баллы</Link> в анкете.</p>
          </section>
        )}

        {program.history.length > 0 ? (
          <section className="card col g12" aria-labelledby="hist">
            <h2 id="hist" className="t3">Проходные баллы по годам</h2>
            <HistoryChart history={program.history} you={student} decimals={isCert} />
            <div className="col g6 sm mu">
              <span className="rw g8"><span style={{ width: 18, height: 3, background: 'var(--ac)', borderRadius: 2, flex: 'none' }} />{isCert ? 'Проходной средний балл аттестата' : 'Проходной балл (сумма ЕГЭ)'}</span>
              {program.history.some((row) => row.places != null) ? <span className="rw g8"><span style={{ width: 18, height: 10, background: 'var(--acs)', borderRadius: 3, flex: 'none' }} />Бюджетные места</span> : null}
              {program.history.some((row) => row.places == null && row.totalPlaces != null) ? <span className="rw g8"><span style={{ width: 18, height: 10, background: 'var(--acs)', borderRadius: 3, flex: 'none' }} />Мест всего (без разбивки)</span> : null}
            </div>
            <p className="xs mu">Проходной балл — балл последнего поступившего на бюджет. Заранее его не знает никто.</p>
          </section>
        ) : null}

        <section className="col g8" aria-labelledby="exams">
          <h2 id="exams" className="t2">Вступительные испытания</h2>
          {isCert ? (
            <div className="card"><p className="b">Вступительных испытаний нет, конкурс по среднему баллу аттестата.</p></div>
          ) : (
            <div className="card col g12">
              <p className="t3">
                {program.groups.map((g) => g.subjects.map((s) => subjectShort[s]).join(' или ')).join(', ').replace(/^./, (c) => c.toUpperCase())}
              </p>
              {program.groups.map((g) => {
                const have = g.subjects.filter((s) => scores[s] !== undefined)
                const best = have.sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))[0]
                const subject = best ?? g.subjects[0]
                const min = g.min?.[subject]
                const score = scores[subject]
                const low = score !== undefined && min !== undefined && score < min
                return (
                  <p key={g.subjects.join()} className="why">
                    <Icon as={low ? IX : ICheck} className={low ? '' : ''} />
                    <span>
                      {g.subjects.length > 1 && !best ? g.subjects.map((s) => subjectShort[s]).join(' или ') : subjectNames[subject]}
                      {score !== undefined ? ` — у тебя ${score}` : ''}
                      {min !== undefined ? `${score !== undefined ? ',' : ' —'} минимум ${min}` : ''}
                    </span>
                  </p>
                )
              })}
            </div>
          )}
        </section>

        <div className="stat-grid">
          {program.tuition ? <div className="fact"><span className="xs mu rw g4"><Icon as={IWallet} size={16} />Платно</span><b>{rub(program.tuition)}/год</b></div> : null}
          <div className="fact"><span className="xs mu rw g4"><Icon as={IClock} size={16} />Срок</span><b>{program.years === null ? 'нет данных' : `${program.years} ${program.years < 5 ? 'года' : 'лет'}`}</b></div>
          <div className="fact"><span className="xs mu rw g4"><Icon as={ICap} size={16} />Форма</span><b>{formNames[program.form]}</b></div>
          <div className="fact"><span className="xs mu rw g4"><Icon as={IBed} size={16} />Общежитие</span><b>{institution.dorm === null ? 'нет данных' : institution.dorm ? 'Есть' : 'Нет'}</b></div>
        </div>

        {program.jobs.length ? (
          <section className="col g8" aria-labelledby="jobs">
            <h2 id="jobs" className="t2">Кем можно работать</h2>
            <div className="rw wrap g8">{program.jobs.map((j) => <span key={j} className="tag" style={{ height: 36, fontSize: 14 }}>{j}</span>)}</div>
          </section>
        ) : null}

        <section className="card2 col g8" aria-label="Источник данных">
          <div className="rw sb g8 wrap">
            <span className="tag">{program.source.status === 'reviewed' ? 'Проверено вручную' : 'Собрано автоматически'}</span>
            <span className="xs mu">Данные на {longDate(program.source.retrievedAt)}</span>
          </div>
          {isStale(program.source.retrievedAt) ? <p className="sm rw g6"><Icon as={IAlert} size={16} />Данные могли устареть</p> : null}
          <a href={program.source.url} target="_blank" rel="noopener noreferrer" className="lnk" style={{ alignSelf: 'flex-start' }}>Источник<Icon as={IExt} size={16} /></a>
          <p className="xs mu">Сверяй важное с официальным сайтом вуза.</p>
        </section>
      </main>
      <div className="foot" style={{ justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: 760 }}><CompareButton id={program.id} size="wide" /></div>
      </div>
      <ChanceExplainer open={explain} onClose={() => setExplain(false)} />
    </>
  )
}
