import type { LucideIcon } from 'lucide-react'
import type { Chance } from '../lib/chance'
import { subjectShort } from '../data/labels'
import { IBan, IChart, IDownT, IHelp, IInfo, IArrow, IUp } from './icons'
import { Icon } from './Icon'

type View = { cls: string; icon: LucideIcon; text: string }

export function chanceView(chance: Chance): View {
  switch (chance.kind) {
    case 'high': return { cls: 'ch-hi', icon: IUp, text: 'Высокий шанс' }
    case 'medium': return { cls: 'ch-md', icon: IArrow, text: 'Средний шанс' }
    case 'low': return { cls: 'ch-lo', icon: IDownT, text: 'Низкий шанс' }
    case 'below-minimum': return { cls: 'ch-no', icon: IBan, text: 'Не допускаешься к конкурсу' }
    case 'few-data': return { cls: 'ch-few', icon: IChart, text: 'Мало данных' }
    case 'missing-score': return { cls: 'ch-na', icon: IHelp, text: `Добавь балл: ${subjectShort[chance.subject]}` }
    case 'no-data': return { cls: 'ch-na', icon: IHelp, text: 'Нет данных о прошлых годах' }
  }
}

/** Category by icon + word + colour, never colour alone. */
export function ChanceBadge({ chance }: { chance: Chance }) {
  const v = chanceView(chance)
  return (
    <span className={`ch ${v.cls}`}>
      <Icon as={v.icon} />
      {v.text}
    </span>
  )
}

export function Disclaimer() {
  return (
    <p className="disc">
      <Icon as={IInfo} />
      <span>Оценка по данным прошлых лет, а не гарантия</span>
    </p>
  )
}

/** Short explanation under the badge for the states that need one (kept out of the badge, which stays one line). */
export function chanceNote(chance: Chance): string | undefined {
  switch (chance.kind) {
    case 'below-minimum': return `${capital(subjectShort[chance.subject])}: балл ниже минимального для этой программы`
    case 'few-data': {
      const what = chance.estimatedFromAverage ? 'среднего балла поступивших' : 'проходного'
      return `Есть только ${chance.lastYear} год: твоя сумма ${chance.above ? 'не ниже' : 'ниже'} ${what} ${chance.lastPassing}. Процент не считаем.`
    }
    case 'no-data': return 'Программа новая или вуз не публиковал баллы.'
    case 'high':
    case 'medium':
    case 'low':
      return chance.estimatedFromAverage ? 'Оценка по среднему баллу поступивших: проходной балл вуз не публиковал.' : undefined
    default: return undefined
  }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
