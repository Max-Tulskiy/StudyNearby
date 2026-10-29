import { ThemeSwitcher } from '../theme/ThemeSwitcher'

export function Profile() {
  return (
    <section className="grid gap-6">
      <h1 className="text-2xl font-bold">Профиль</h1>
      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-lg font-semibold">Оформление</h2>
        <ThemeSwitcher />
      </div>
    </section>
  )
}
