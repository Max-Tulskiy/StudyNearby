import { Link } from 'react-router-dom'
import { getCity, type InstitutionView, type ProgramView } from '../data/api'
import { institutionTypeNames } from '../data/labels'
import { tierLabel, type Tier } from '../lib/geo'
import { placesWord, programsWord } from '../lib/format'
import { addToCompare, removeFromCompare, useCompare } from '../state/compare'
import { useProfile } from '../state/profile'
import { ChanceBadge, Disclaimer, chanceNote } from './ChanceBadge'
import { Sparkline } from './Charts'
import { Icon } from './Icon'
import { IBed, ICap, IBuilding, ICheck, ILayers, IPin, IPlus } from './icons'
import { useToast } from './Toast'

export function LocationTag({ city, tier, sameCity }: { city: string; tier: Tier; sameCity?: boolean }) {
  const label = sameCity ? 'в твоём городе' : tierLabel[tier]
  return (
    <span className={`tag ${tier === 0 ? 'tag-a' : ''}`}>
      <Icon as={IPin} />
      {city} · {label}
    </span>
  )
}

export function CompareButton({ id, size = 'normal' }: { id: string; size?: 'normal' | 'wide' }) {
  const ids = useCompare()
  const toast = useToast()
  const on = ids.includes(id)
  return (
    <button
      type="button"
      className={`btn ${on ? 'btn-p' : 'btn-s'} ${size === 'wide' ? 'w100' : 'btn-sm w100'}`}
      aria-pressed={on}
      onClick={() => {
        if (on) {
          removeFromCompare(id)
          return
        }
        const result = addToCompare(id)
        if (result === 'full') toast('В сравнении уже три программы. Убери одну, чтобы добавить эту.')
        else toast('Добавлено в сравнение')
      }}
    >
      <Icon as={on ? ICheck : IPlus} />
      {on ? 'В сравнении' : 'В сравнение'}
    </button>
  )
}

export function ProgramCard({ view }: { view: ProgramView }) {
  const profile = useProfile()
  const user = getCity(profile.cityId)
  const { program, institution, city, tier } = view
  const sorted = [...program.history].sort((a, b) => b.year - a.year)
  const last = sorted[0]
  const prev = sorted[1]
  const isCert = program.groups.length === 0
  return (
    <article className="card col g12">
      <div className="col g4">
        <h3 className="t3">
          <Link to={`/program/${program.id}`} style={{ textDecoration: 'none' }}>{program.name}</Link>
        </h3>
        <p className="sm mu num">{program.code} · {institution.shortName}</p>
      </div>
      <div className="rw wrap g6">
        <LocationTag city={city.name} tier={tier} sameCity={user?.id === city.id} />
        {view.budgetPlaces > 0 ? <span className="tag">{placesWord(view.budgetPlaces)}</span> : null}
      </div>
      {last ? (
        <div className="rw g12">
          <Sparkline history={program.history} you={view.studentSum} />
          <p className="sm num">
            Проходной {last.year}: {isCert ? String(last.passing).replace('.', ',') : last.passing}
            {prev ? ` (${prev.year}: ${isCert ? String(prev.passing).replace('.', ',') : prev.passing})` : ''}
            {view.studentSum !== undefined ? (<><br />Твоя сумма: <b>{view.studentSum}</b></>) : null}
          </p>
        </div>
      ) : null}
      {view.reasons.length ? (
        <div className="col g4">
          {view.reasons.map((r) => (
            <p key={r} className="why"><Icon as={ICheck} />{r}</p>
          ))}
        </div>
      ) : null}
      {view.chance ? (
        <div className="col g6">
          <div><ChanceBadge chance={view.chance} /></div>
          {chanceNote(view.chance) ? <p className="sm mu">{chanceNote(view.chance)}</p> : null}
          <Disclaimer />
        </div>
      ) : null}
      <div className="rw g8">
        <Link to={`/program/${program.id}`} className="btn btn-o btn-sm f1">Подробнее</Link>
        <div className="f1" style={{ minWidth: 0 }}><CompareButton id={program.id} /></div>
      </div>
    </article>
  )
}

const typeIcon = { university: ICap, branch: ILayers, college: IBuilding, technikum: IBuilding } as const

export function InstitutionCard({ view }: { view: InstitutionView }) {
  const profile = useProfile()
  const user = getCity(profile.cityId)
  const { institution, city, tier, programs } = view
  return (
    <article className="card col g12">
      <Link to={`/institution/${institution.id}`} className="rw g12" style={{ textDecoration: 'none', alignItems: 'flex-start', minHeight: 44 }}>
        <span className="oic"><Icon as={typeIcon[institution.type]} size={24} /></span>
        <span className="col g4 f1">
          <span className="t3">{institution.name}</span>
          <span className="xs mu">{institutionTypeNames[institution.type]} · {city.name}</span>
        </span>
      </Link>
      <div className="rw wrap g6">
        <LocationTag city={city.name} tier={tier} sameCity={user?.id === city.id} />
        {institution.detail === 'full' && programs.length > 0 ? <span className="tag">{programsWord(programs.length)}</span> : null}
        {institution.dorm ? <span className="tag"><Icon as={IBed} />общежитие</span> : null}
        {institution.detail === 'basic' ? <span className="tag">данные уточняются</span> : null}
      </div>
    </article>
  )
}
