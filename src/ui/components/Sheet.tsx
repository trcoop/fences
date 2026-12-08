import { useEffect, type ReactNode } from 'react'

interface Props {
  label: string
  actions: ReactNode
  children: ReactNode
  /** Makes the sheet modal: a dimmed backdrop that closes it when tapped. */
  onClose?: () => void
  className?: string
}

/** Dialog card that slides up from the bottom of the screen. */
export function Sheet({ label, actions, children, onClose, className = '' }: Props) {
  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className={`sheet${onClose ? ' is-modal' : ''} ${className}`} role="dialog" aria-live="polite" aria-label={label} aria-modal={!!onClose}>
      {onClose && <div className="sheet-backdrop" onClick={onClose} />}
      <div className="sheet-card">
        {children}
        <div className="sheet-actions">{actions}</div>
      </div>
    </div>
  )
}
