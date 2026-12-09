import { useEffect, type ReactNode } from 'react'

interface Props {
  label: string
  actions: ReactNode
  children: ReactNode
  /** Makes the sheet modal: a dimmed backdrop that closes it when tapped. */
  onClose?: () => void
  /** Dims and blocks the screen without closing on a tap (for work in progress). */
  blocking?: boolean
  /** Confirmations are centred; lists and settings read from the left. */
  align?: 'center' | 'start'
  className?: string
}

/** Dialog card that slides up from the bottom of the screen. */
export function Sheet({ label, actions, children, onClose, blocking = false, align = 'center', className = '' }: Props) {
  const modal = !!onClose || blocking
  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div
      className={`sheet${modal ? ' is-modal' : ''}${align === 'start' ? ' is-start' : ''} ${className}`}
      role="dialog"
      aria-live="polite"
      aria-label={label}
      aria-modal={modal}
    >
      {modal && <div className="sheet-backdrop" onClick={onClose} />}
      <div className="sheet-card">
        {children}
        <div className="sheet-actions">{actions}</div>
      </div>
    </div>
  )
}
