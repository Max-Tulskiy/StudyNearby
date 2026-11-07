import type { YearStat } from '../data/types'
import { num } from '../lib/format'

type SparkProps = { history: YearStat[]; you?: number; width?: number; height?: number }

/** Passing score per year as a small line; the dashed line is the student's score. */
export function Sparkline({ history, you, width = 96, height = 40 }: SparkProps) {
  const data = [...history].filter((d) => d.passing! !== null).sort((a, b) => a.year - b.year)
  if (data.length < 2) return null
  const values = data.map((d) => d.passing!).concat(you !== undefined ? [you] : [])
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo || 1
  const y = (v: number) => 6 + (1 - (v - lo) / span) * (height - 12)
  const x = (i: number) => 4 + (i / (data.length - 1)) * (width - 14)
  const points = data.map((d, i) => `${x(i).toFixed(1)},${y(d.passing!).toFixed(1)}`).join(' ')
  const last = data[data.length - 1]
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Проходные баллы по годам" style={{ flex: 'none' }}>
      {you !== undefined ? <path d={`M2 ${y(you)}H${width - 2}`} className="c-you" /> : null}
      <polyline points={points} className="spark" />
      <circle cx={x(data.length - 1)} cy={y(last.passing!)} r="3.5" className="c-dot" />
    </svg>
  )
}

type ChartProps = { history: YearStat[]; you?: number; decimals?: boolean }

/** Large history chart: passing score line + published places as bars + "you are here". */
export function HistoryChart({ history, you, decimals }: ChartProps) {
  const data = [...history].filter((d) => d.passing! !== null).sort((a, b) => a.year - b.year)
  if (data.length === 0) return null
  const W = 300
  const H = 250
  const left = 14
  const right = 14
  const top = 34
  const lineBottom = 146
  const barTop = 172
  const barMax = 36
  const values = data.map((d) => d.passing!).concat(you !== undefined ? [you] : [])
  const lo = Math.min(...values) - (decimals ? 0.1 : 6)
  const hi = Math.max(...values) + (decimals ? 0.1 : 6)
  const y = (v: number) => top + (1 - (v - lo) / (hi - lo)) * (lineBottom - top)
  const step = data.length > 1 ? (W - left - right) / (data.length - 1) : 0
  const x = (i: number) => (data.length > 1 ? left + i * step : W / 2)
  const count = (d: YearStat) => d.places ?? d.totalPlaces ?? 0
  const maxPlaces = Math.max(...data.map(count), 1)
  const fmt = (v: number) => (decimals ? num(v) : String(Math.round(v)))
  const desc = data.map((d) => `${d.year}: проходной ${fmt(d.passing!)}, ${d.places != null ? `бюджетных мест ${d.places}` : d.totalPlaces != null ? `мест всего ${d.totalPlaces}` : 'места не указаны'}`).join('; ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Проходные баллы по годам. ${desc}`} style={{ display: 'block', maxWidth: 520, margin: '0 auto' }}>
      <path d={`M${left} ${lineBottom + 6}H${W - right}`} className="c-grid" />
      {you !== undefined ? (
        <g>
          <path d={`M${left} ${y(you)}H${W - right}`} className="c-you" />
          <rect x={W - right - 62} y={y(you) - 12} width="62" height="22" rx="11" className="f-tx" />
          <text x={W - right - 31} y={y(you) + 3} textAnchor="middle" className="c-tb" style={{ fill: 'var(--bg)' }}>
            Ты · {fmt(you)}
          </text>
        </g>
      ) : null}
      {data.length > 1 ? <polyline points={data.map((d, i) => `${x(i)},${y(d.passing!)}`).join(' ')} className="c-line" /> : null}
      {data.map((d, i) => (
        <g key={d.year}>
          <circle cx={x(i)} cy={y(d.passing!)} r="5" className="c-dot" />
          <text x={x(i)} y={y(d.passing!) - 11} textAnchor="middle" className="c-tb">{fmt(d.passing!)}</text>
          <rect x={x(i) - 13} y={barTop + barMax - (count(d) / maxPlaces) * barMax} width="26" height={(count(d) / maxPlaces) * barMax} rx="5" className="c-bar" />
          <text x={x(i)} y={barTop + barMax - 4} textAnchor="middle" className="c-t" style={{ fill: 'var(--tx)', fontWeight: 650 }}>{d.places ?? d.totalPlaces ?? '—'}</text>
          {d.places == null && d.totalPlaces != null ? <text x={x(i)} y={barTop + barMax + 10} textAnchor="middle" className="c-t">всего</text> : null}
          <text x={x(i)} y={barTop + barMax + 30} textAnchor="middle" className="c-t">{d.year}</text>
        </g>
      ))}
    </svg>
  )
}
