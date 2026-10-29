/* Backdrop click closes the dialog; keyboard users already have Escape (native <dialog>). */
/* oxlint-disable jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */
import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  open: boolean
  onClose: () => void
  variant: 'sheet' | 'dialog'
  /** Accessible name; use aria-labelledby with an element id inside for visible titles. */
  label: string
  children: ReactNode
}

/**
 * Bottom sheet or centred dialog on the native <dialog> element: it traps
 * focus, closes on Escape and restores focus without extra code.
 */
export function Modal({ open, onClose, variant, label, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal?.()
    if (!open && dialog.open) dialog.close?.()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={variant === 'sheet' ? 'sheet' : 'dlg'}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      {open ? children : null}
    </dialog>
  )
}
