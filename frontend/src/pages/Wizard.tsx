import { useLayoutEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCity, getRegion, regionMap } from '../data/api'
import { sphereNames, subjectNames } from '../data/labels'
import type { Sphere, SubjectId } from '../data/types'
import { num } from '../lib/format'
import {
  achievementList, finishAnswers, profileStore, startNewAnswers, updateProfile, useProfile,
  type ExamEntry, type FormPref, type Level, type Relocate, type Status,
} from '../state/profile'
import { Icon } from '../ui/Icon'
import { IAlertC, ICap, ICheck, IHelp, IPlus, IRight, ISparkle, IWrench, IX } from '../ui/icons'
import { Modal } from '../ui/Modal'

type StepId = 'status' | 'level' | 'exams' | 'cert' | 'ach' | 'spheres' | 'prio' | 'reloc'

function Radio({ on, title, hint, icon, onClick }: { on: boolean; title: string; hint?: string; icon?: typeof ICap; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`opt ${on ? 'on' : ''}`} onClick={onClick}>
      {icon ? <span className="oic"><Icon as={icon} /></span> : null}
      <span className="col g4 f1">
        <span>{title}</span>
        {hint ? <span className="xs mu" style={{ fontWeight: 400 }}>{hint}</span> : null}
      </span>
      <span className="rad" aria-hidden="true" />
    </button>
  )
}

const statuses: { id: Status; title: string; hint?: string }[] = [
  { id: 'g8', title: '8 класс' },
  { id: 'g9', title: '9 класс', hint: 'Можно поступать в колледж' },
  { id: 'g10', title: '10 класс' },
  { id: 'g11', title: '11 класс', hint: 'Вуз или колледж' },
  { id: 'graduate', title: 'Уже окончил школу' },
  { id: 'college', title: 'Учусь в колледже' },
]

function StatusStep() {
  const p = useProfile()
  return (
    <div className="col g8" role="radiogroup" aria-label="Класс">
      {statuses.map((s) => <Radio key={s.id} on={p.status === s.id} title={s.title} hint={s.hint} onClick={() => updateProfile({ status: s.id })} />)}
    </div>
  )
}

const levels: { id: Level; title: string; hint: string; icon: typeof ICap }[] = [
  { id: 'university', title: 'Вуз', hint: 'Бакалавриат или специалитет, после 11 класса', icon: ICap },
  { id: 'college', title: 'Колледж или техникум', hint: 'После 9 или 11 класса, профессия за 2–4 года', icon: IWrench },
  { id: 'unknown', title: 'Пока не знаю', hint: 'Покажем и то, и другое — это нормально', icon: IHelp },
]

function LevelStep() {
  const p = useProfile()
  return (
    <div className="col g8" role="radiogroup" aria-label="Куда поступать">
      {levels.map((l) => <Radio key={l.id} on={p.level === l.id} title={l.title} hint={l.hint} icon={l.icon} onClick={() => updateProfile({ level: l.id })} />)}
    </div>
  )
}

const allSubjects = Object.keys(subjectNames) as SubjectId[]

function ExamRow({ entry, onChange, onRemove }: { entry: ExamEntry; onChange: (patch: Partial<ExamEntry>) => void; onRemove: () => void }) {
  const [raw, setRaw] = useState(entry.score === undefined ? '' : String(entry.score))
  const invalid = raw !== '' && !(/^\d{1,3}$/.test(raw) && Number(raw) <= 100)
  const name = subjectNames[entry.subject]
  return (
    <div className="card col g12" style={{ padding: 14 }}>
      <div className="rw sb">
        <h3 className="t3" style={{ fontSize: 15 }}>{name}</h3>
        <button type="button" className="ib" aria-label={`Убрать предмет: ${name}`} onClick={onRemove}><Icon as={IX} /></button>
      </div>
      <div className="rw g12" style={{ alignItems: 'flex-end' }}>
        <div className="seg f1" role="group" aria-label={`${name}: сдал или планирую`}>
          <button type="button" className={entry.kind === 'taken' ? 'on' : ''} aria-pressed={entry.kind === 'taken'} onClick={() => onChange({ kind: 'taken' })}>Сдал</button>
          <button type="button" className={entry.kind === 'planned' ? 'on' : ''} aria-pressed={entry.kind === 'planned'} onClick={() => onChange({ kind: 'planned' })}>Планирую</button>
        </div>
        <div className="fld" style={{ width: 84 }}>
          <label className="xs mu" htmlFor={`score-${entry.subject}`}>{entry.kind === 'taken' ? 'Балл' : 'Ожидаю'}</label>
          <input
            id={`score-${entry.subject}`}
            className={`num-in num ${invalid ? 'err' : ''}`}
            inputMode="numeric"
            value={raw}
            aria-invalid={invalid}
            aria-describedby={invalid ? `err-${entry.subject}` : undefined}
            onChange={(e) => {
              const v = e.target.value.replace(/\s/g, '')
              setRaw(v)
              const ok = v !== '' && /^\d{1,3}$/.test(v) && Number(v) <= 100
              // An invalid value must never stay stored from an earlier keystroke.
              onChange({ score: ok ? Number(v) : undefined })
            }}
          />
        </div>
      </div>
      {invalid ? <p id={`err-${entry.subject}`} className="hint err" role="alert"><Icon as={IAlertC} size={16} />Балл должен быть от 0 до 100</p> : null}
    </div>
  )
}

function ExamsStep() {
  const p = useProfile()
  const [picker, setPicker] = useState(false)
  const free = allSubjects.filter((s) => !p.exams.some((e) => e.subject === s))
  return (
    <div className="col g12">
      {p.exams.map((e) => (
        <ExamRow
          key={e.subject}
          entry={e}
          onChange={(patch) => updateProfile(({ exams }) => exams.some((x) => x.subject === e.subject)
            ? { exams: exams.map((x) => x.subject === e.subject ? { ...x, ...patch } : x) }
            : undefined)}
          onRemove={() => updateProfile(({ exams }) => ({ exams: exams.filter((x) => x.subject !== e.subject) }))}
        />
      ))}
      <button type="button" className="btn btn-o w100" onClick={() => setPicker(true)} disabled={free.length === 0}><Icon as={IPlus} />Добавить предмет</button>
      <p className="sm mu">
        Не знаешь, что выбрать? <Link to="/articles/choose-ege" className="lnk" style={{ minHeight: 0 }}>Как выбрать ЕГЭ</Link>
      </p>
      <Modal open={picker} onClose={() => setPicker(false)} variant="sheet" label="Добавить предмет">
        <div className="sheet-head"><h2 className="t3">Добавить предмет</h2><button type="button" className="ib" aria-label="Закрыть" onClick={() => setPicker(false)}><Icon as={IX} /></button></div>
        <div className="sheet-body">
          {free.map((s) => (
            <button key={s} type="button" className="opt" onClick={() => {
              updateProfile(({ exams }) => exams.some((x) => x.subject === s) ? undefined : { exams: [...exams, { subject: s, kind: 'planned' }] })
              setPicker(false)
            }}>
              {subjectNames[s]}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}

function CertStep() {
  const p = useProfile()
  const value = p.certAvg ?? 4
  const rounded = (v: number) => Math.min(5, Math.max(3, Math.round(v * 10) / 10))
  const adjust = (by: number) => updateProfile(({ certAvg }) => ({ certAvg: rounded((certAvg ?? 4) + by) }))
  return (
    <div className="col g12">
      <div className="card col g12" style={{ alignItems: 'center' }}>
        <output className="num" style={{ fontSize: 56, fontWeight: 750, lineHeight: 1 }} aria-live="polite">{p.certAvg === undefined ? '—' : num(value)}</output>
        <label htmlFor="cert" className="sm mu">Средний балл, от 3,0 до 5,0</label>
        <input id="cert" type="range" min={3} max={5} step={0.1} value={value} onChange={(e) => updateProfile({ certAvg: rounded(Number(e.target.value)) })} aria-valuetext={num(value)} />
        <div className="rw sb w100 xs mu num"><span>3,0</span><span>3,5</span><span>4,0</span><span>4,5</span><span>5,0</span></div>
      </div>
      <div className="stepper">
        <button type="button" className="btn btn-s" onClick={() => adjust(-0.1)}>−0,1</button>
        <button type="button" className="btn btn-s" onClick={() => adjust(0.1)}>+0,1</button>
      </div>
      <p className="sm mu">Для колледжей это главный показатель при поступлении.</p>
    </div>
  )
}

function AchStep() {
  const p = useProfile()
  const toggle = (id: string) => updateProfile(({ achievements }) => ({
    achievements: achievements.includes(id) ? achievements.filter((x) => x !== id) : [...achievements, id],
  }))
  return (
    <div className="col g8" role="group" aria-label="Достижения">
      {achievementList.map((a) => {
        const on = p.achievements.includes(a.id)
        return (
          <button key={a.id} type="button" role="checkbox" aria-checked={on} className={`opt ${on ? 'on' : ''}`} onClick={() => toggle(a.id)}>
            <span className="cbx" aria-hidden="true">{on ? <Icon as={ICheck} size={16} /> : null}</span>
            <span className="col g4 f1"><span>{a.label}</span>{'hint' in a ? <span className="xs mu" style={{ fontWeight: 400 }}>{a.hint}</span> : null}</span>
          </button>
        )
      })}
      <button type="button" role="checkbox" aria-checked={p.achievements.length === 0} className={`opt ${p.achievements.length === 0 ? 'on' : ''}`} onClick={() => updateProfile({ achievements: [] })}>
        <span className="cbx" aria-hidden="true">{p.achievements.length === 0 ? <Icon as={ICheck} size={16} /> : null}</span>
        Ничего из этого
      </button>
    </div>
  )
}

function SpheresStep() {
  const p = useProfile()
  const toggle = (s: Sphere) => updateProfile(({ spheres }) => ({
    spheres: spheres.includes(s) ? spheres.filter((x) => x !== s) : [...spheres, s],
  }))
  return (
    <div className="col g16">
      <div className="rw wrap g8" role="group" aria-label="Сферы интересов">
        {(Object.keys(sphereNames) as Sphere[]).map((s) => {
          const on = p.spheres.includes(s)
          return (
            <button key={s} type="button" aria-pressed={on} className={`chip ${on ? 'on' : ''}`} onClick={() => toggle(s)}>
              {on ? <Icon as={ICheck} size={16} /> : null}{sphereNames[s]}
            </button>
          )
        })}
      </div>
      <Link to="/test" className="card rw g12" style={{ textDecoration: 'none' }}>
        <span className="oic"><Icon as={ISparkle} /></span>
        <span className="col g4 f1"><span className="t3" style={{ fontSize: 15 }}>Не уверен?</span><span className="sm mu">Короткий тест склонностей, 2 минуты</span></span>
        <Icon as={IRight} className="mu" />
      </Link>
    </div>
  )
}

function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <div className="swrow">
      <span className="b f1" id={`sw-${label}`}>{label}</span>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={`sw-${label}`} className={`sw ${on ? 'on' : ''}`} onClick={onToggle} />
    </div>
  )
}

function PrioStep() {
  const p = useProfile()
  const pr = p.priorities
  const set = (patch: Partial<typeof pr>) => updateProfile(({ priorities }) => ({ priorities: { ...priorities, ...patch } }))
  const forms: { id: FormPref; label: string }[] = [{ id: 'full', label: 'Очная' }, { id: 'part', label: 'Очно-заочная' }, { id: 'any', label: 'Любая' }]
  return (
    <div className="col g16">
      <div className="card col" style={{ padding: '0 16px' }}>
        <Switch on={pr.budgetOnly} label="Только бюджетные места" onToggle={() => set({ budgetOnly: !pr.budgetOnly })} />
      </div>
      <div className="fld">
        <span className="lbl" id="form-l">Форма обучения</span>
        <div className="seg" role="group" aria-labelledby="form-l">
          {forms.map((f) => <button key={f.id} type="button" className={pr.form === f.id ? 'on' : ''} aria-pressed={pr.form === f.id} onClick={() => set({ form: f.id })}>{f.label}</button>)}
        </div>
      </div>
      <div className="fld">
        <label className="lbl" htmlFor="tuition">Если платно — не дороже</label>
        <div className="inp">
          <input
            id="tuition"
            inputMode="numeric"
            value={pr.maxTuition ?? ''}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); set({ maxTuition: v ? Number(v) : undefined }) }}
            style={{ flex: 1, border: 0, outline: 0, background: 'transparent', font: 'inherit', color: 'var(--tx)', minWidth: 0 }}
            placeholder="150000"
          />
          <span className="mu sm">₽ в год</span>
        </div>
        <span className="hint">Оставь пустым, если не важно</span>
      </div>
    </div>
  )
}

function RelocStep() {
  const p = useProfile()
  const city = getCity(p.cityId)
  const region = getRegion(city?.regionCode ?? p.regionCode)
  const neighbors = region ? regionMap.get(region.code)!.neighbors.map((c) => getRegion(c)?.name.replace(/ (область|обл\.)$/, '')).filter(Boolean).join(', ') : ''
  const opts: { id: Relocate; title: string; hint?: string; show: boolean }[] = [
    { id: 'city', title: 'Только мой город', hint: city?.name, show: Boolean(city) },
    { id: 'region', title: 'Мой регион', hint: region?.name, show: Boolean(region) },
    { id: 'near', title: 'Соседние регионы', hint: neighbors || undefined, show: true },
    { id: 'all', title: 'Вся Россия', show: true },
  ]
  return (
    <div className="col g8">
      <div className="col g8" role="radiogroup" aria-label="Готовность переехать">
        {opts.filter((o) => o.show).map((o) => <Radio key={o.id} on={p.relocate === o.id} title={o.title} hint={o.hint} onClick={() => updateProfile({ relocate: o.id })} />)}
      </div>
    </div>
  )
}

const copy: Record<StepId, { title: string; text: string; Body: () => React.ReactElement }> = {
  status: { title: 'В каком ты классе?', text: 'Подберём программы под твой этап.', Body: StatusStep },
  level: { title: 'Куда хочешь поступать?', text: 'Можно поменять позже.', Body: LevelStep },
  exams: { title: 'Какие ЕГЭ сдаёшь?', text: 'Отметь, сдал экзамен или только планируешь. Балл можно примерный.', Body: ExamsStep },
  cert: { title: 'Средний балл аттестата', text: 'Если аттестата ещё нет — возьми средний по четвертным.', Body: CertStep },
  ach: { title: 'Есть достижения?', text: 'Некоторые вузы дают за них дополнительные баллы.', Body: AchStep },
  spheres: { title: 'Что тебе интересно?', text: 'Выбери сколько хочешь.', Body: SpheresStep },
  prio: { title: 'Что для тебя важно?', text: '', Body: PrioStep },
  reloc: { title: 'Готов переехать?', text: 'Покажем программы в этих пределах.', Body: RelocStep },
}

export function Wizard() {
  const navigate = useNavigate()
  const profile = useProfile()
  const early = profile.status === 'g8' || profile.status === 'g9'
  const steps = useMemo<StepId[]>(
    () => (early ? ['status', 'level', 'cert', 'ach', 'spheres', 'prio', 'reloc'] : ['status', 'level', 'exams', 'cert', 'ach', 'spheres', 'prio', 'reloc']),
    [early],
  )
  const index = Math.min(profile.step, steps.length - 1)
  const id = steps[index]
  const { title, text, Body } = copy[id]
  const last = index === steps.length - 1
  const go = (i: number) => updateProfile({ step: i })
  const done = () => { profileStore.set(finishAnswers); navigate('/', { replace: true }) }
  // Opening the questionnaire again after it was finished is a new pass, not an edit.
  useLayoutEffect(() => { const p = profileStore.get(); if (p.answered && p.step === 0) startNewAnswers() }, [])

  return (
    <>
      <div className="wz-top">
        <div className="rw">
          <button type="button" className="ib" aria-label="Закрыть анкету" onClick={() => navigate('/', { replace: true })}><Icon as={IX} size={24} /></button>
          <span className="sm mu" style={{ flex: 1, textAlign: 'center' }}>Шаг {index + 1} из {steps.length}</span>
          {last ? <span style={{ width: 96 }} /> : <button type="button" className="lnk" style={{ width: 96, justifyContent: 'flex-end' }} onClick={() => go(index + 1)}>Пропустить</button>}
        </div>
        <div className="prog" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={index + 1} aria-label="Прогресс анкеты"><div style={{ width: `${((index + 1) / steps.length) * 100}%` }} /></div>
      </div>
      <main className="scr col g16" key={id}>
        <div className="col g8">
          <h1 className="t1">{title}</h1>
          {text ? <p className="b mu">{text}</p> : null}
        </div>
        <Body />
      </main>
      <div className="foot">
        <button type="button" className="btn btn-o" onClick={() => (index === 0 ? navigate('/', { replace: true }) : go(index - 1))}>Назад</button>
        <button type="button" className="btn btn-p" onClick={() => (last ? done() : go(index + 1))}>{last ? 'Показать программы' : 'Далее'}</button>
      </div>
    </>
  )
}
