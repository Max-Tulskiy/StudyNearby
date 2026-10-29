import { useOnlineStatus } from '../../hooks/useOnlineStatus'

type Props = {
  onRetry: () => void
}

export function ErrorState({ onRetry }: Props) {
  const online = useOnlineStatus()
  return (
    <div
      role="alert"
      className="grid justify-items-center gap-3 rounded-2xl border border-border bg-surface px-6 py-10 text-center"
    >
      <h2 className="text-lg font-semibold">
        {online ? 'Не удалось загрузить данные' : 'Нет соединения с интернетом'}
      </h2>
      <p className="max-w-md text-muted">
        {online ? 'Что-то пошло не так. Попробуй ещё раз.' : 'Проверь подключение и попробуй снова.'}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 min-w-11 cursor-pointer rounded-xl bg-primary px-5 font-medium text-primary-contrast"
      >
        Повторить
      </button>
    </div>
  )
}
