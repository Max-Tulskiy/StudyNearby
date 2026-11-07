import { Link, useNavigate } from 'react-router-dom'
import { getCity, getRegion, listArticles } from '../data/api'
import { Icon } from '../ui/Icon'
import { IArrow, IClock, IEdit, ILock, IPin, IRight, IScale, IShield } from '../ui/icons'
import { Logo } from '../ui/Logo'
import { profileStore, updateProfile, useProfile } from '../state/profile'

function Illustration() {
  return (
    <svg viewBox="0 0 328 120" width="100%" height="120" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="0" y="0" width="328" height="120" rx="20" className="f-acs" />
      <path d="M20 100H308" className="s-bd" strokeWidth="2" strokeLinecap="round" />
      <path d="M42 100V70l22-18 22 18v30z" className="f-sf s-ac" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="57" y="80" width="14" height="20" rx="3" className="f-ac" />
      <path d="M94 94C136 94 146 66 190 72S226 88 234 88" fill="none" className="s-ac" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" />
      <circle cx="128" cy="86" r="9" className="f-sf s-ac" strokeWidth="2" /><path d="M128 95v5" className="s-ac" strokeWidth="2" />
      <circle cx="150" cy="90" r="6" className="f-sf s-ac" strokeWidth="2" /><path d="M150 96v4" className="s-ac" strokeWidth="2" />
      <path d="M232 64l36-15 36 15z" className="f-ac" />
      <rect x="236" y="64" width="64" height="36" className="f-sf s-ac" strokeWidth="2.5" />
      <path d="M248 70v26M261 70v26M275 70v26M288 70v26" className="s-ac" strokeWidth="3" strokeLinecap="round" />
      <path d="M268 8c-7.7 0-14 6-14 13.6C254 31 268 44 268 44s14-13 14-22.4C282 14 275.7 8 268 8z" className="f-ac" />
      <circle cx="268" cy="21.5" r="5" className="f-on" />
    </svg>
  )
}

function CityCard() {
  const profile = useProfile()
  const navigate = useNavigate()
  const city = getCity(profile.cityId)
  const region = getRegion(city?.regionCode ?? profile.regionCode)
  if (!city && !region) {
    return (
      <section className="card col g12 citycard" aria-label="Твой город">
        <div className="rw g12">
          <span className="oic"><Icon as={IPin} /></span>
          <div className="col g4 f1">
            <h2 className="t3">Укажи город</h2>
            <p className="sm mu">Так мы покажем, что есть рядом. Можно пропустить.</p>
          </div>
        </div>
        <Link to="/city" className="btn btn-p w100">Указать город</Link>
      </section>
    )
  }
  const approx = profile.cityApprox && !profile.cityConfirmed
  return (
    <section className="card col g12 citycard" aria-label="Твой город">
      <div className="rw g12" style={{ alignItems: 'flex-start' }}>
        <span className="oic"><Icon as={IPin} /></span>
        <div className="col g4 f1">
          <p className="ov">Твой город</p>
          <p className="t3">{city ? `${city.name},` : region?.name}</p>
          {city ? <p className="b mu">{region?.name}</p> : null}
        </div>
        {approx ? <span className="tag" style={{ alignSelf: 'flex-start' }}>примерно</span> : null}
      </div>
      <div className="rw g8">
        <button type="button" className="btn btn-s f1" onClick={() => navigate('/city?edit=1')}>
          <Icon as={IEdit} />Изменить
        </button>
        {approx ? (
          <button type="button" className="btn btn-p f1" onClick={() => updateProfile({ cityApprox: false, cityConfirmed: true })}>
            Всё верно
          </button>
        ) : null}
      </div>
    </section>
  )
}

const steps = [
  { icon: IPin, title: '1. Укажи город', text: 'Покажем, что есть рядом, в регионе и у соседей.' },
  { icon: IEdit, title: '2. Ответь на вопросы', text: 'Баллы, интересы, что важно. Можно пропускать.' },
  { icon: IScale, title: '3. Сравни и реши', text: 'Проходные баллы прошлых лет и шанс — для размышления.' },
] as const

export function Home() {
  const navigate = useNavigate()
  const profile = useProfile()
  const articles = listArticles().slice(0, 2)
  const start = () => navigate(profile.cityId || profile.regionCode || profile.citySkipped ? '/wizard' : '/city?next=/wizard')
  void profileStore
  return (
    <>
      <header className="bar bar--title">
        <Logo />
        <span className="ttl" style={{ fontSize: 16, fontWeight: 750, marginLeft: 6 }}>Поступай рядом</span>
        <Link to="/privacy" className="ib" aria-label="Конфиденциальность"><Icon as={IShield} size={24} /></Link>
      </header>
      <main className="page col g24">
        <div className="hero">
          <section className="col g12 hero-head" style={{ paddingTop: 8 }}>
            <h1 className="t1">Найди, где учиться, рядом с домом</h1>
            <p className="b mu" style={{ maxWidth: 560 }}>
              Покажем вузы и колледжи поблизости, проходные баллы прошлых лет и твой шанс поступить. Выбор за тобой.
            </p>
          </section>
          <div className="hero-art"><Illustration /></div>
          <div className="col g8 hero-actions">
            <button type="button" className="btn btn-p w100" onClick={start}>Подобрать<Icon as={IArrow} /></button>
            <Link to="/search" className="btn btn-o w100">Открыть поиск</Link>
          </div>
        </div>
        <CityCard />

        <section className="col g12" aria-labelledby="how">
          <h2 id="how" className="t2">Как это работает</h2>
          <div className="grid3 steps">
            {steps.map(({ icon, title, text }) => (
              <div key={title} className="card rw g12" style={{ alignItems: 'flex-start' }}>
                <span className="oic"><Icon as={icon} /></span>
                <div className="col g4"><h3 className="t3">{title}</h3><p className="sm mu">{text}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="col g12" aria-labelledby="tips">
          <div className="rw sb">
            <h2 id="tips" className="t2">Как не ошибиться</h2>
            <Link to="/articles" className="lnk">Все статьи</Link>
          </div>
          <div className="grid3">
            {articles.map((a) => (
              <Link key={a.slug} to={`/articles/${a.slug}`} className="card rw g12" style={{ textDecoration: 'none' }}>
                <span className="col g8 f1">
                  <span className="t3">{a.title}</span>
                  <span className="xs mu rw g4"><Icon as={IClock} size={16} />{a.minutes} мин чтения</span>
                </span>
                <Icon as={IRight} className="mu" />
              </Link>
            ))}
          </div>
        </section>
        <p className="xs mu rw g6"><Icon as={ILock} size={16} />Без регистрации. Данные — только в твоём браузере.</p>
      </main>
    </>
  )
}
