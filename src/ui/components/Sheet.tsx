import type { ReactNode } from 'react'

interface Props {
  label: string
  actions: ReactNode
  children: ReactNode
}

/** Non-modal dialog card that slides up from the bottom of the screen. */
export function Sheet({ label, actions, children }: Props) {
  return (
    <div className="sheet" role="dialog" aria-live="polite" aria-label={label}>
      <div className="sheet-card">
        {children}
        <div className="sheet-actions">{actions}</div>
      </div>
    </div>
  )
}
