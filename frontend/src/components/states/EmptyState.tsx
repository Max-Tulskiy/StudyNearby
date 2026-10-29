import type { ReactNode } from 'react'

type Props = {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="grid justify-items-center gap-3 rounded-2xl border border-border bg-surface px-6 py-10 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? <p className="max-w-md text-muted">{description}</p> : null}
      {action}
    </div>
  )
}
