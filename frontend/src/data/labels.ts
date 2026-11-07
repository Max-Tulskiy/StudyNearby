import type { InstitutionType, ProgramLevel, SubjectId, Sphere, StudyForm } from './types'

export const subjectNames: Record<SubjectId, string> = {
  rus: 'Русский язык',
  math: 'Математика (профиль)',
  phys: 'Физика',
  inf: 'Информатика',
  chem: 'Химия',
  bio: 'Биология',
  hist: 'История',
  soc: 'Обществознание',
  eng: 'Иностранный язык',
  lit: 'Литература',
  geo: 'География',
  creative: 'Творческое испытание',
  professional: 'Профессиональное испытание',
  physical: 'Физическая подготовка',
}

/** Short form used inside sentences. */
export const subjectShort: Record<SubjectId, string> = {
  rus: 'русский язык',
  math: 'математика',
  phys: 'физика',
  inf: 'информатика',
  chem: 'химия',
  bio: 'биология',
  hist: 'история',
  soc: 'обществознание',
  eng: 'иностранный язык',
  lit: 'литература',
  geo: 'география',
  creative: 'творческое испытание',
  professional: 'профессиональное испытание',
  physical: 'физическая подготовка',
}

export const sphereNames: Record<Sphere, string> = {
  it: 'IT',
  med: 'Медицина',
  eng: 'Инженерия',
  edu: 'Педагогика',
  eco: 'Экономика',
  art: 'Творчество',
  law: 'Право',
  bio: 'Биология и экология',
  lang: 'Языки',
  sport: 'Спорт',
  media: 'Медиа',
  service: 'Сервис и туризм',
}

export const institutionTypeNames: Record<InstitutionType, string> = {
  university: 'Вуз',
  branch: 'Филиал вуза',
  college: 'Колледж',
  technikum: 'Техникум',
  unclassified: 'Учебное заведение',
}

export const levelNames: Record<ProgramLevel, string> = {
  bachelor: 'бакалавриат',
  specialist: 'специалитет',
  spo: 'СПО',
}

export const formNames: Record<StudyForm, string> = {
  full: 'Очная',
  part: 'Очно-заочная',
  extramural: 'Заочная',
}
