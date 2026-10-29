import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { Icon } from './Icon'
import { IAlert, IRefresh, ISearch, IWifiOff } from './icons'

function Centered({ icon, tone, title, text, children }: { icon: LucideIcon; tone?: 'er'; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="col g12" style={{ alignItems: 'center', textAlign: 'center', padding: '28px 8px' }}>
      <div
        className="oic"
        style={{ width: 56, height: 56, borderRadius: 18, ...(tone === 'er' ? { background: 'var(--er-bg)', color: 'var(--er)' } : { background: 'var(--acs)' }) }}
      >
        <Icon as={icon} size={24} />
      </div>
      <h2 className="t2">{title}</h2>
      {text ? <p className="b mu" style={{ maxWidth: 360 }}>{text}</p> : null}
      <div className="col g8 w100" style={{ maxWidth: 360 }}>{children}</div>
    </div>
  )
}

/** Skeleton shaped like the cards that will replace it. */
export function LoadingList({ rows = 3 }: { rows?: number }) {
  return (
    <output aria-busy="true" className="col g12" style={{ display: 'flex' }}>
      <span className="xs" style={{ position: 'absolute', left: -9999 }}>Загрузка…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden="true" className="card col g12">
          <div className="rw g12">
            <div className="sk" style={{ width: 40, height: 40, borderRadius: 12 }} />
            <div className="col g8 f1">
              <div className="sk" style={{ height: 14, width: '80%' }} />
              <div className="sk" style={{ height: 12, width: '45%' }} />
            </div>
          </div>
          <div className="rw g8">
            <div className="sk" style={{ height: 26, width: 110 }} />
            <div className="sk" style={{ height: 26, width: 90 }} />
          </div>
        </div>
      ))}
    </output>
  )
}

export function EmptyView({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return <Centered icon={ISearch} title={title} text={text}>{children}</Centered>
}

export function ErrorView({ code, onRetry }: { code?: number; onRetry: () => void }) {
  const online = useOnlineStatus()
  if (!online) {
    return (
      <div role="alert">
        <Centered icon={IWifiOff} title="Нет интернета" text="Покажем сохранённое, когда связь вернётся — обновим.">
          <button type="button" className="btn btn-s" onClick={onRetry}>Проверить снова</button>
        </Centered>
      </div>
    )
  }
  return (
    <div role="alert">
      <Centered icon={IAlert} tone="er" title="Не получилось загрузить" text="Это сбой у нас, не у тебя. Попробуй ещё раз через минуту.">
        <button type="button" className="btn btn-p" onClick={onRetry}><Icon as={IRefresh} />Повторить</button>
        {code ? <p className="xs mu">Код ошибки: {code}</p> : null}
      </Centered>
    </div>
  )
}
