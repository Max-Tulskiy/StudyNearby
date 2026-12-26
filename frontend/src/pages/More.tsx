/* The safe action (cancel) gets focus in the destructive dialog. */
/* oxlint-disable jsx-a11y/no-autofocus */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCity, getRegion } from '../data/api'
import { sphereNames, subjectNames } from '../data/labels'
import { num } from '../lib/format'
import { compareStore, useCompare } from '../state/compare'
import { hasProfileData, profileStore, statusLabels, useProfile } from '../state/profile'
import { applyTheme, readTheme, saveTheme, type Theme } from '../theme/theme'
import { Icon } from '../ui/Icon'
import { IEdit, IMonitor, IMoon, IRight, IShield, ISun, ITrash, IBook, ICalendar } from '../ui/icons'
import { Modal } from '../ui/Modal'
import { PageTitle } from '../ui/TopBar'
import { useToast } from '../ui/Toast'

const themes: { value: Theme; label: string; icon: typeof ISun }[] = [
  { value: 'system', label: 'Как в системе', icon: IMonitor },
  { value: 'light', label: 'Светлая', icon: ISun },
  { value: 'dark', label: 'Тёмная', icon: IMoon },
]

function ThemePicker() {
  const [theme, setTheme] = useState<Theme>(readTheme)
  function choose(next: Theme) {
    setTheme(next)
    applyTheme(next)
    saveTheme(next)
  }
  return (
    <fieldset style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <legend className="ov" style={{ marginBottom: 8 }}>Тема</legend>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {themes.map(({ value, label, icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            onClick={() => choose(value)}
            className={`opt ${theme === value ? 'on' : ''}`}
            style={{ flexDirection: 'column', justifyContent: 'center', gap: 6, textAlign: 'center', fontSize: 14, minHeight: 80 }}
          >
            <Icon as={icon} size={24} />
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rw sb g12" style={{ padding: '12px 0', borderBottom: '1px solid var(--bd)' }}>
      <span className="b mu">{label}</span>
      <span className="b num" style={{ fontWeight: 650, textAlign: 'right' }}>{value}</span>
    </div>
  )
}

export function MyData() {
  const profile = useProfile()
  const city = getCity(profile.cityId)
  const region = getRegion(profile.regionCode)
  const hasAny = profile.answered || city || profile.exams.length > 0
  if (!hasAny) {
    return (
      <div className="card col g12">
        <p className="b">Пока ничего не заполнено. Ответь на несколько вопросов — и мы подберём программы.</p>
        <Link to="/wizard" className="btn btn-p">Заполнить анкету</Link>
      </div>
    )
  }
  return (
    <div className="card col" style={{ padding: '4px 16px' }}>
      {profile.status ? <Row label="Класс" value={statusLabels[profile.status]} /> : null}
      {city ? <Row label="Город" value={city.name} /> : region ? <Row label="Регион" value={region.name} /> : null}
      {profile.certAvg !== undefined ? <Row label="Аттестат" value={num(profile.certAvg)} /> : null}
      {profile.exams.length > 0 ? (
        <div className="col g8" style={{ padding: '12px 0', borderBottom: '1px solid var(--bd)' }}>
          <span className="b mu">ЕГЭ</span>
          {profile.exams.map((e) => (
            <div key={e.subject} className="rw sb g12">
              <span className="b">{subjectNames[e.subject]}</span>
              <span className="b num">
                <b>{e.score ?? '—'}</b> <span className="mu">· {e.kind === 'taken' ? 'сдал' : 'планирую'}</span>
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {profile.spheres.length > 0 ? (
        <div className="col g8" style={{ padding: '12px 0' }}>
          <span className="b mu">Интересы</span>
          <div className="rw wrap g6">
            {profile.spheres.map((s) => <span key={s} className="tag">{sphereNames[s]}</span>)}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function More() {
  const navigate = useNavigate()
  const toast = useToast()
  const [confirm, setConfirm] = useState<'ready' | 'failed' | null>(null)
  const profile = useProfile()
  const compare = useCompare()

  function erase() {
    const profileDeleted = profileStore.reset()
    const compareDeleted = compareStore.reset()
    if (!profileDeleted || !compareDeleted) {
      setConfirm('failed')
      return
    }
    setConfirm(null)
    toast('Данные удалены из этого браузера')
  }

  return (
    <main className="page col g20">
      <PageTitle>Ещё</PageTitle>

      <section className="card col g8" aria-labelledby="about-project">
        <h2 id="about-project" className="t2">О проекте</h2>
        <p className="b">
          «Поступай рядом» — веб-сервис для школьников. Он помогает найти вузы и колледжи рядом с домом,
          сравнить программы обучения и оценить шансы на поступление по данным прошлых лет.
        </p>
        <p className="b">
          Сайт разработала Тульская Елизавета в 10 классе в рамках индивидуального проекта на тему
          «Разработка веб-сервиса для систематизации данных о региональных вузах и колледжах с целью
          снижения риска ошибочного профессионального самоопределения учащихся».
        </p>
      </section>

      <ThemePicker />

      <section className="col g8" aria-labelledby="my-data">
        <div className="rw sb">
          <h2 id="my-data" className="ov">Мои данные</h2>
          <button type="button" className="lnk" onClick={() => navigate('/wizard')}>
            <Icon as={IEdit} size={16} />Изменить
          </button>
        </div>
        <MyData />
      </section>

      <section className="col g8" aria-label="Материалы">
        <Link to="/privacy" className="card rw g12" style={{ textDecoration: 'none' }}>
          <span className="oic"><Icon as={IShield} /></span>
          <span className="b f1" style={{ fontWeight: 650 }}>Конфиденциальность</span>
          <Icon as={IRight} className="mu" />
        </Link>
        <Link to="/articles" className="card rw g12" style={{ textDecoration: 'none' }}>
          <span className="oic"><Icon as={IBook} /></span>
          <span className="b f1" style={{ fontWeight: 650 }}>Статьи о выборе</span>
          <Icon as={IRight} className="mu" />
        </Link>
        <Link to="/open-days" className="card rw g12" style={{ textDecoration: 'none' }}>
          <span className="oic"><Icon as={ICalendar} /></span>
          <span className="b f1" style={{ fontWeight: 650 }}>Дни открытых дверей</span>
          <Icon as={IRight} className="mu" />
        </Link>
      </section>

      <button type="button" className="btn btn-do w100" onClick={() => setConfirm('ready')} disabled={!hasProfileData(profile) && compare.length === 0}>
        <Icon as={ITrash} />Удалить мои данные
      </button>

      <Modal open={confirm !== null} onClose={() => setConfirm(null)} variant="dialog" label="Удалить твои данные?">
        <div className="oic" style={{ background: 'var(--er-bg)', color: 'var(--er)' }}><Icon as={ITrash} /></div>
        <h2 className="t2">Удалить твои данные?</h2>
        <p className="b mu">Сотрём из браузера баллы, ответы анкеты, город и регион, результат теста и список сравнения. Вернуть их не получится — придётся заполнить заново.</p>
        {confirm === 'failed' ? <p className="hint err" role="alert">Не получилось удалить все данные. Попробуй ещё раз.</p> : null}
        <button type="button" className="btn btn-d w100" onClick={erase}>Удалить</button>
        <button type="button" className="btn btn-s w100" onClick={() => setConfirm(null)} autoFocus>Отмена</button>
      </Modal>
    </main>
  )
}
