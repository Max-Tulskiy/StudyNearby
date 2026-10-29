import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCity } from '../data/api'
import { institutions } from '../data/fixtures'
import { shortDate } from '../lib/format'
import { useProfile } from '../state/profile'
import { Icon } from '../ui/Icon'
import { ICalendar, IRight } from '../ui/icons'
import { TopBar } from '../ui/TopBar'
import { EmptyView } from '../ui/States'

export function OpenDays() {
  const profile = useProfile()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const userRegion = getCity(profile.cityId)?.regionCode ?? profile.regionCode
  const items = institutions
    .flatMap((i) => i.openDays.map((d) => ({ i, d, city: getCity(i.cityId)! })))
    .filter(({ d }) => d.date >= today)
    .sort((a, b) => a.d.date.localeCompare(b.d.date) || Number(b.city.regionCode === userRegion) - Number(a.city.regionCode === userRegion))
  return (
    <>
      <TopBar title="Дни открытых дверей" backTo="/more" />
      <main className="page col g12" style={{ maxWidth: 720 }}>
        <p className="b mu">Ближайшие дни открытых дверей. Приходи, смотри и задавай вопросы — выбор за тобой.</p>
        {items.length === 0 ? <EmptyView title="Пока нет дат" text="Как только заведения сообщат о днях открытых дверей, они появятся здесь." /> : null}
        {items.map(({ i, d, city }) => (
          <Link key={i.id + d.date} to={`/institution/${i.id}`} className="card rw g12" style={{ textDecoration: 'none' }}>
            <span className="oic"><Icon as={ICalendar} /></span>
            <span className="col g4 f1">
              <span className="t3" style={{ fontSize: 15.5 }}>{shortDate(d.date)}</span>
              <span className="sm">{i.shortName}</span>
              <span className="xs mu">{city.name}</span>
            </span>
            <Icon as={IRight} className="mu" />
          </Link>
        ))}
      </main>
    </>
  )
}
