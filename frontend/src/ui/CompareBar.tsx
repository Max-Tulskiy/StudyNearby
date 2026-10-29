import { Link } from 'react-router-dom'
import { MAX_COMPARE, useCompare } from '../state/compare'

/** Floating bar shown while something is in the compare list. */
export function CompareBar() {
  const ids = useCompare()
  if (ids.length === 0) return null
  return (
    <div className="cmpbar" role="region" aria-label="Сравнение">
      <span className="f1">В сравнении: {ids.length} из {MAX_COMPARE}</span>
      <Link to="/compare" className="btn">Сравнить</Link>
    </div>
  )
}
