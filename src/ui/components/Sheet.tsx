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
  // A modal sheet holds the screen behind it still (see sheet.css).
  useEffect(() => {
    if (!modal) return
    const root = document.documentElement
    root.dataset.sheets = String(Number(root.dataset.sheets ?? 0) + 1)
    return () => {
      const n = Number(root.dataset.sheets ?? 1) - 1
      if (n > 0) root.dataset.sheets = String(n)
      else delete root.dataset.sheets
    }
  }, [modal])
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
