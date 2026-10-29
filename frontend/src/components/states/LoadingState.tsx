export function LoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <output aria-busy="true" className="grid gap-3">
      <span className="sr-only">Загрузка…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-24 rounded-2xl bg-surface-2 motion-safe:animate-pulse"
        />
      ))}
    </output>
  )
}
