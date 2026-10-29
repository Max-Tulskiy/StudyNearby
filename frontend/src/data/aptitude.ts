import type { AptitudeType } from '../state/profile'
import type { Sphere } from './types'

export type TypeInfo = {
  id: AptitudeType
  title: string
  text: string
  tags: string[]
  /** Spheres added to the profile after the student confirms. */
  spheres: Sphere[]
  activities: string[]
}

/** Klimov's five professional types. Each has six activity statements. */
export const types: Record<AptitudeType, TypeInfo> = {
  nature: {
    id: 'nature', title: 'Человек — природа', text: 'Живое и окружающий мир: растения, животные, вода, земля.',
    tags: ['Биология', 'Экология', 'Медицина'], spheres: ['bio', 'med'],
    activities: [
      'Выяснить, почему у растения желтеют листья',
      'Понаблюдать за животными и записать, чем они питаются',
      'Взять пробу воды в реке и узнать, чистая ли она',
      'Ухаживать за садом или огородом',
      'Выяснить, какие птицы живут рядом с домом',
      'Помочь вылечить питомца',
    ],
  },
  tech: {
    id: 'tech', title: 'Человек — техника', text: 'Устройства и механизмы: собрать, наладить, улучшить.',
    tags: ['Инженерия', 'Энергетика', 'Электроника'], spheres: ['eng'],
    activities: [
      'Разобраться, почему не работает программа или прибор',
      'Собрать модель или устройство по схеме',
      'Починить велосипед или электросамокат',
      'Придумать, как сделать механизм надёжнее',
      'Настроить роутер или принтер',
      'Разобрать старый телефон и посмотреть, как он устроен',
    ],
  },
  people: {
    id: 'people', title: 'Человек — человек', text: 'Общение и помощь: учить, лечить, организовывать, объяснять.',
    tags: ['Педагогика', 'Медицина', 'Сервис'], spheres: ['edu', 'service', 'med'],
    activities: [
      'Объяснить младшему брату тему, которую он не понял',
      'Помирить двух друзей',
      'Организовать общий праздник для класса',
      'Выслушать человека, которому плохо, и поддержать',
      'Провести экскурсию для новичков',
      'Помочь пожилому человеку освоить смартфон',
    ],
  },
  sign: {
    id: 'sign', title: 'Человек — знаковая система', text: 'Числа, коды, тексты, схемы. Нравится находить закономерности.',
    tags: ['IT', 'Экономика', 'Аналитика'], spheres: ['it', 'eco'],
    activities: [
      'Посчитать, какой тариф выгоднее для семьи',
      'Найти закономерность в числах или таблице',
      'Написать небольшую программу',
      'Навести порядок в файлах и таблицах',
      'Расшифровать код или шифр',
      'Составить расписание, чтобы всё влезло',
    ],
  },
  art: {
    id: 'art', title: 'Человек — художественный образ', text: 'Творчество: придумывать, оформлять, рассказывать, показывать.',
    tags: ['Творчество', 'Медиа', 'Языки'], spheres: ['art', 'media', 'lang'],
    activities: [
      'Придумать, как оформить школьный праздник',
      'Нарисовать афишу или смонтировать видео',
      'Написать рассказ или стихотворение',
      'Сочинить музыку или текст песни',
      'Придумать дизайн комнаты',
      'Поставить небольшую сценку',
    ],
  },
}

const order: AptitudeType[] = ['nature', 'tech', 'people', 'sign', 'art']

/**
 * 15 questions: all 10 pairs of types once, then five more pairs that form a
 * cycle. Every type therefore appears exactly six times among the options.
 */
const pairs: [AptitudeType, AptitudeType][] = []
for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) pairs.push([order[i], order[j]])
for (let i = 0; i < order.length; i++) pairs.push([order[(i + 1) % order.length], order[i]])

export type Question = { a: { type: AptitudeType; text: string }; b: { type: AptitudeType; text: string } }

export const questions: Question[] = (() => {
  const used: Record<AptitudeType, number> = { nature: 0, tech: 0, people: 0, sign: 0, art: 0 }
  const take = (t: AptitudeType) => ({ type: t, text: types[t].activities[used[t]++] })
  return pairs.map(([a, b]) => ({ a: take(a), b: take(b) }))
})()

export type Answer = 'a' | 'b' | 'both'

export function score(answers: Answer[]): Record<AptitudeType, number> {
  const out: Record<AptitudeType, number> = { nature: 0, tech: 0, people: 0, sign: 0, art: 0 }
  answers.forEach((answer, i) => {
    const q = questions[i]
    if (!q) return
    if (answer === 'a') out[q.a.type] += 1
    else if (answer === 'b') out[q.b.type] += 1
    else {
      out[q.a.type] += 0.5
      out[q.b.type] += 0.5
    }
  })
  return out
}

/** The leading type, or all tied leaders; plus the runner-up when the leader is unique. */
export function leaders(scores: Record<AptitudeType, number>): AptitudeType[] {
  const sorted = [...order].sort((x, y) => scores[y] - scores[x] || order.indexOf(x) - order.indexOf(y))
  const top = scores[sorted[0]]
  const tied = sorted.filter((t) => scores[t] === top)
  if (tied.length >= 2) return tied
  return [sorted[0], sorted[1]]
}
