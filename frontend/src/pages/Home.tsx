import { Link } from 'react-router-dom'

const primaryLink =
  'inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-6 font-semibold text-primary-contrast'
const secondaryLink =
  'inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 font-semibold text-text'

export function Home() {
  return (
    <section className="grid gap-6 py-6">
      <h1 className="text-3xl font-bold leading-tight md:text-5xl">
        Найди, где учиться, рядом с домом
      </h1>
      <p className="max-w-xl text-lg text-muted">
        Вузы и колледжи твоего региона, проходные баллы прошлых лет и шанс поступить с твоими
        результатами.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link to="/match" className={primaryLink}>
          Подобрать
        </Link>
        <Link to="/catalog" className={secondaryLink}>
          Открыть каталог
        </Link>
      </div>
    </section>
  )
}
