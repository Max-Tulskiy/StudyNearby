import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCity } from '../data/api'
import { institutionViews } from '../data/api'
import { useInfiniteQuery } from '@tanstack/react-query'
import { shortDate } from '../lib/format'
import { useProfile } from '../state/profile'
import { Icon } from '../ui/Icon'
import { ICalendar, IRight } from '../ui/icons'
import { TopBar } from '../ui/TopBar'
import { EmptyView, ErrorView, LoadingList } from '../ui/States'

export function OpenDays() {
  const profile = useProfile()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const userRegion = getCity(profile.cityId)?.regionCode ?? profile.regionCode
  const query = useInfiniteQuery({ queryKey: ['open-days', profile.cityId, profile.regionCode], initialPageParam: 0,
    queryFn: ({ pageParam }) => institutionViews(profile, { scope: 'all' }, pageParam),
    getNextPageParam: (last, pages) => last.total > pages.flatMap((p) => p.items).length ? pages.length * 50 : undefined,
  })
  const items = (query.data?.pages.flatMap((p) => p.items) ?? [])
    .flatMap(({ institution: i, city }) => i.openDays.map((d) => ({ i, d, city })))
    .filter(({ d }) => d.date >= today)
    .sort((a, b) => a.d.date.localeCompare(b.d.date) || Number(b.city.regionCode === userRegion) - Number(a.city.regionCode === userRegion))
  return (
    <>
      <TopBar title="Дни открытых дверей" backTo="/more" />
      <main className="page col g12" style={{ maxWidth: 720 }}>
        <p className="b mu">Ближайшие дни открытых дверей. Приходи, смотри и задавай вопросы — выбор за тобой.</p>
        {query.isPending ? <LoadingList /> : null}
        {query.isError ? <ErrorView onRetry={() => query.refetch()} /> : null}
        {query.data && items.length === 0 ? <EmptyView title="Пока нет дат" text="Как только заведения сообщат о днях открытых дверей, они появятся здесь." /> : null}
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
        {query.hasNextPage ? <button type="button" className="btn btn-o" onClick={() => query.fetchNextPage()}>Показать ещё</button> : null}
      </main>
    </>
  )
}
