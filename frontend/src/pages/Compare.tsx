import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { programView, type ProgramView } from '../data/api'
import { formNames, subjectShort } from '../data/labels'
import { num, rub } from '../lib/format'
import { removeFromCompare, useCompare } from '../state/compare'
import { useProfile } from '../state/profile'
import { ChanceBadge, Disclaimer } from '../ui/ChanceBadge'
import { Icon } from '../ui/Icon'
import { IX } from '../ui/icons'
import { getProgram } from '../data/api'
import { EmptyView, ErrorView, LoadingList } from '../ui/States'

type Row = { label: string; cell: (v: ProgramView) => React.ReactNode; key?: (v: ProgramView) => string }

const last = (v: ProgramView) => [...v.program.history].sort((a, b) => b.year - a.year)[0]

const rows: Row[] = [
  {
    label: 'Шанс',
    cell: (v) => (v.chance ? <ChanceBadge chance={v.chance} /> : <span className="mu">Добавь баллы</span>),
    key: (v) => v.chance?.kind ?? 'none',
  },
  { label: 'Заведение', cell: (v) => v.institution.shortName },
  { label: 'Город', cell: (v) => v.city.name },
  {
    label: `Проходной`,
    cell: (v) => {
      const l = last(v)
      return l && (l.passing ?? l.average) !== null ? `${v.program.groups.length ? l.passing ?? l.average : num((l.passing ?? l.average)!)} (${l.year})` : 'нет данных'
    },
  },
  { label: 'Бюджетных мест', cell: (v) => (last(v)?.places != null ? String(last(v).places) : '—') },
  { label: 'Мест всего', cell: (v) => (last(v)?.places == null && last(v)?.totalPlaces != null ? String(last(v)!.totalPlaces) : '—') },
  { label: 'Стоимость', cell: (v) => (v.program.tuition ? `${rub(v.program.tuition)}/год` : '—') },
  { label: 'Форма', cell: (v) => formNames[v.program.form] },
  { label: 'Общежитие', cell: (v) => (v.institution.dorm === null ? 'нет данных' : v.institution.dorm ? 'Есть' : 'Нет') },
  {
    label: 'Экзамены',
    cell: (v) => (v.program.groups.length ? v.program.groups.map((g) => g.subjects.map((s) => subjectShort[s]).join(' или ')).join(', ') : 'Нет, по аттестату'),
  },
]

export function Compare() {
  const ids = useCompare()
  const profile = useProfile()
  const queries = useQueries({ queries: ids.map((id) => ({ queryKey: ['program', id], queryFn: () => getProgram(id) })) })
  const views = queries.flatMap((q) => q.data?.city ? [programView(q.data.program, profile, q.data.institution, q.data.city)] : [])

  if (ids.length && queries.some((q) => q.isPending)) return <main className="page"><LoadingList /></main>
  if (ids.length && queries.every((q) => q.isError)) return <main className="page"><ErrorView onRetry={() => { void Promise.all(queries.map((q) => q.refetch())) }} /></main>
  if (views.length === 0) {
    return (
      <main className="page col g16">
        <h1 className="t2" style={{ minHeight: 56, display: 'flex', alignItems: 'center' }}>Сравнение</h1>
        <svg viewBox="0 0 120 80" width="140" aria-hidden="true" style={{ alignSelf: 'center' }}>
          <rect x="10" y="10" width="46" height="60" rx="8" className="f-sf s-bd" strokeWidth="2" />
          <path d="M18 24h30M18 34h30M18 44h20" className="s-bd" strokeWidth="3" strokeLinecap="round" />
          <rect x="64" y="10" width="46" height="60" rx="8" className="f-acs s-ac" strokeWidth="2" strokeDasharray="4 4" />
          <path d="M87 30v20M77 40h20" className="s-ac" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <EmptyView title="Пока нечего сравнивать" text="Добавь до трёх программ кнопкой «В сравнение» — в подборе или в поиске.">
          <Link to="/search" className="btn btn-p">Открыть поиск</Link>
          <Link to="/" className="btn btn-o">К подбору</Link>
        </EmptyView>
      </main>
    )
  }

  return (
    <main className="page col g12">
      <div className="rw sb" style={{ minHeight: 56 }}>
        <h1 className="t2">Сравнение</h1>
        <span className="sm mu" aria-live="polite">{views.length} из 3</span>
      </div>
      <p className="sm mu">Подсвечены строки, где программы <b className="acc">отличаются</b>. Таблицу можно листать вбок.</p>
      {/* A scrolling region must be focusable so keyboard users can scroll it (axe: scrollable-region-focusable). */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="cmpw" tabIndex={0} role="region" aria-label="Таблица сравнения программ">
        <table className="cmp">
          <thead>
            <tr>
              <th scope="col">Программа</th>
              {views.map((v) => (
                <th key={v.program.id} scope="col">
                  <div className="col g4">
                    <Link to={`/program/${v.program.id}`} style={{ fontWeight: 700, fontSize: 14.5 }}>{v.program.name}</Link>
                    <span className="xs mu num">{v.program.code}</span>
                    <button type="button" className="tbtn xs mu" onClick={() => removeFromCompare(v.program.id)} aria-label={`Убрать из сравнения: ${v.program.name}`}>
                      <Icon as={IX} size={16} />Убрать
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const keys = views.map((v) => (r.key ? r.key(v) : String(extract(r.cell(v)))))
              const differs = views.length > 1 && new Set(keys).size > 1
              return (
                <tr key={r.label}>
                  <th scope="row">
                    {r.label}
                    {differs ? <><br /><span className="dmk">≠ отличается</span></> : null}
                  </th>
                  {views.map((v) => <td key={v.program.id} className={differs ? 'df' : ''}>{r.cell(v)}</td>)}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="card2"><Disclaimer /></div>
    </main>
  )
}

/** Plain text of a cell, used to decide whether a row differs. */
function extract(node: React.ReactNode): string {
  return typeof node === 'string' || typeof node === 'number' ? String(node) : ''
}
