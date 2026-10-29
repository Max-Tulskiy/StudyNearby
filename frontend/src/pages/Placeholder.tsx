import { Link } from 'react-router-dom'
import { EmptyState } from '../components/states'

type Props = {
  title: string
  description: string
}

/** Stand-in for sections delivered by later changes. */
export function Placeholder({ title, description }: Props) {
  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <EmptyState
        title="Раздел скоро появится"
        description={description}
        action={
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-2 px-5 font-medium"
          >
            На главную
          </Link>
        }
      />
    </section>
  )
}
