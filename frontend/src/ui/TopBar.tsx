import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import { IBack, IX } from './icons'

type Props = {
  title: string
  /** Where "back" goes when there is no history to return to. */
  backTo?: string
  close?: boolean
  actions?: ReactNode
  /** Title is the page heading, not a repeat of a heading below. */
  heading?: boolean
}

export function TopBar({ title, backTo = '/', close, actions, heading = true }: Props) {
  const navigate = useNavigate()
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(backTo, { replace: true }))
  return (
    <header className="bar">
      <button type="button" className="ib" onClick={goBack} aria-label={close ? 'Закрыть' : 'Назад'}>
        <Icon as={close ? IX : IBack} size={24} />
      </button>
      {heading ? <h1 className="ttl">{title}</h1> : <span className="ttl">{title}</span>}
      {actions}
    </header>
  )
}

/** Large page title with no back button, for the tab roots. */
export function PageTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="rw sb" style={{ minHeight: 56 }}>
      <h1 className="t2">{children}</h1>
      {right}
    </div>
  )
}
