import { Link } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { IBook, ILock, IShield, ITrash, IUser } from '../ui/icons'
import { TopBar } from '../ui/TopBar'

const blocks = [
  { icon: IBook, title: 'Что хранится у тебя', text: 'Класс, город, баллы, интересы, ответы анкеты, список сравнения и тема — в браузере на этом устройстве. Баллы и ответы на наш сервер не уходят: шансы считаются прямо в браузере.' },
  { icon: IUser, title: 'Что видит сервер', text: 'Чтобы показать вузы и колледжи, браузер запрашивает у сервера списки: город, регион, фильтры и предметы. Каждый запрос записывается в журнал сервера — IP-адрес, адрес запроса и браузер — и хранится 7 дней, чтобы замечать атаки. Имя, телефон, почту и школу мы не спрашиваем.' },
  { icon: ILock, title: 'Геопозиция', text: 'Только по кнопке «Определить». Координаты нужны, чтобы найти ближайший город; в журнал сервера они не попадают.' },
  { icon: ITrash, title: 'Как удалить', text: 'Ещё → «Удалить мои данные». Или очисти данные сайта в настройках браузера.' },
] as const

export function Privacy() {
  return (
    <>
      <TopBar title="Конфиденциальность" backTo="/more" />
      <main className="page col g20" style={{ maxWidth: 720 }}>
        <div className="col g8">
          <span className="oic" style={{ width: 48, height: 48 }}><Icon as={IShield} size={24} /></span>
          <h2 className="t1">Что происходит с данными</h2>
          <p className="b mu">Без регистрации и без аккаунтов. Вот что происходит с данными.</p>
        </div>
        {blocks.map(({ icon, title, text }) => (
          <section key={title} className="card rw g12" style={{ alignItems: 'flex-start' }}>
            <span className="oic"><Icon as={icon} /></span>
            <div className="col g4 f1">
              <h3 className="t3">{title}</h3>
              <p className="b mu">{text}</p>
            </div>
          </section>
        ))}
        <section className="card col g8">
          <h3 className="t3">Источники данных</h3>
          <p className="b mu">
            Города и их координаты — <a href="https://www.geonames.org">GeoNames</a>, лицензия CC BY 4.0.
            Регионы и границы между ними — Wikidata, лицензия CC0. Карта — Яндекс Карты: когда ты открываешь карту, браузер загружает её с серверов Яндекса.
          </p>
        </section>
        <Link to="/more" className="btn btn-p w100">Перейти в «Ещё»</Link>
      </main>
    </>
  )
}
