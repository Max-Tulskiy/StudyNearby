import { Link } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { IBook, ILock, IShield, ITrash, IUser } from '../ui/icons'
import { TopBar } from '../ui/TopBar'

const blocks = [
  { icon: IBook, title: 'Что записываем', text: 'Класс, город, баллы, интересы, ответы анкеты, список сравнения, выбранную тему. Всё это — только в твоём браузере.' },
  { icon: IUser, title: 'Что не записываем', text: 'Имя, телефон, почту, школу. Координаты: по ним только узнаём город и сразу забываем. IP-адрес не сохраняем.' },
  { icon: ILock, title: 'Где хранится', text: 'Только в этом браузере на этом устройстве. На наш сервер профиль не уходит: баллы передаются в запросе подбора и нигде не записываются.' },
  { icon: ITrash, title: 'Как удалить', text: 'Ещё → «Удалить мои данные». Или очисти данные сайта в настройках браузера.' },
] as const

export function Privacy() {
  return (
    <>
      <TopBar title="Конфиденциальность" backTo="/more" />
      <main className="page col g20" style={{ maxWidth: 720 }}>
        <div className="col g8">
          <span className="oic" style={{ width: 48, height: 48 }}><Icon as={IShield} size={24} /></span>
          <h2 className="t1">Твои данные — у тебя</h2>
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
          <h3 className="t3">Анонимная статистика</h3>
          <p className="b mu">Мы считаем, какими разделами пользуются: просмотры страниц, поиск, подбор, добавление в сравнение. Без имени, без IP-адреса, без точных баллов (только диапазоны по десять) и без текста поиска. События хранятся 90 дней, потом остаются только суммы по дням. Сторонних счётчиков и рекламы нет.</p>
        </section>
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
