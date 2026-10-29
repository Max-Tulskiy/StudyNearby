import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { IInfo } from './icons'
import { Icon } from './Icon'

const ToastContext = createContext<(message: string) => void>(() => {})

export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((text: string) => {
    setMessage(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(null), 3200)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      {message ? (
        <div className="toast" role="status">
          <Icon as={IInfo} />
          <span>{message}</span>
        </div>
      ) : null}
    </ToastContext.Provider>
  )
}
