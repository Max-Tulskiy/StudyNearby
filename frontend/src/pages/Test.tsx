import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { leaders, questions, score, types, type Answer } from '../data/aptitude'
import { sphereNames } from '../data/labels'
import { updateProfile, useProfile } from '../state/profile'
import { useToast } from '../ui/Toast'
import { Icon } from '../ui/Icon'
import { IInfo, IX } from '../ui/icons'

export function TestPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const profile = useProfile()
  const [answers, setAnswers] = useState<Answer[]>([])
  const [showResult, setShowResult] = useState(Boolean(profile.aptitude))
  const index = answers.length

  const result = profile.aptitude
  function answer(a: Answer) {
    const next = [...answers, a]
    if (next.length >= questions.length) {
      const scores = score(next)
      updateProfile({ aptitude: { scores, leaders: leaders(scores) } })
      setAnswers([])
      setShowResult(true)
    } else {
      setAnswers(next)
    }
  }

  if (showResult && result) {
    return (
      <>
        <header className="wz-top"><div className="rw">
          <button type="button" className="ib" aria-label="Закрыть" onClick={() => navigate(-1)}><Icon as={IX} size={24} /></button>
          <span className="sm mu" style={{ flex: 1, textAlign: 'center' }}>Твои склонности</span>
          <span style={{ width: 44 }} />
        </div></header>
        <main className="scr col g16">
          <div className="col g8">
            <h1 className="t1">Похоже, тебе ближе всего</h1>
          </div>
          {result.leaders.map((id, i) => {
            const t = types[id]
            return (
              <section key={id} className={`card col g8 ${i === 0 ? '' : ''}`} aria-label={t.title}>
                <h2 className="t3">{t.title}</h2>
                <p className="b mu">{t.text}</p>
                <div className="rw wrap g6">{t.tags.map((x) => <span key={x} className="tag tag-a">{x}</span>)}</div>
              </section>
            )
          })}
          <p className="disc"><Icon as={IInfo} /><span>Это подсказка для размышления, а не диагноз. Интересы меняются — пройди тест ещё раз через полгода.</span></p>
        </main>
        <div className="foot" style={{ flexDirection: 'column' }}>
          <button
            type="button"
            className="btn btn-p"
            onClick={() => {
              const add = result.leaders.flatMap((id) => types[id].spheres)
              let applied = false
              updateProfile(({ aptitude, spheres }) => {
                if (aptitude !== result) return
                applied = true
                return { spheres: Array.from(new Set([...spheres, ...add])) }
              })
              if (!applied) return
              toast(`Добавили в интересы: ${Array.from(new Set(add)).map((s) => sphereNames[s]).join(', ')}`)
              navigate(-1)
            }}
          >
            Добавить в интересы
          </button>
          <button type="button" className="btn btn-o" onClick={() => { setAnswers([]); setShowResult(false); updateProfile({ aptitude: undefined }) }}>Пройти заново</button>
        </div>
      </>
    )
  }

  const q = questions[index]
  return (
    <>
      <header className="wz-top">
        <div className="rw">
          <button type="button" className="ib" aria-label="Закрыть тест" onClick={() => navigate(-1)}><Icon as={IX} size={24} /></button>
          <span className="sm mu" style={{ flex: 1, textAlign: 'center' }}>Вопрос {index + 1} из {questions.length}</span>
          <span style={{ width: 44 }} />
        </div>
        <div className="prog" role="progressbar" aria-valuemin={1} aria-valuemax={questions.length} aria-valuenow={index + 1} aria-label="Прогресс теста"><div style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>
      </header>
      <main className="scr col g16" key={index}>
        <h1 className="t1">Что тебе интереснее?</h1>
        <div className="col g12">
          <button type="button" className="opt" style={{ minHeight: 84 }} onClick={() => answer('a')}>{q.a.text}</button>
          <p className="b mu" style={{ textAlign: 'center' }}>или</p>
          <button type="button" className="opt" style={{ minHeight: 84 }} onClick={() => answer('b')}>{q.b.text}</button>
        </div>
      </main>
      <div className="foot">
        <button type="button" className="btn btn-o" disabled={index === 0} onClick={() => setAnswers(answers.slice(0, -1))}>Назад</button>
        <button type="button" className="btn btn-s" onClick={() => answer('both')}>Оба одинаково</button>
      </div>
    </>
  )
}
