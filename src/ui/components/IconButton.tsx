import type { ReactNode } from 'react'

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button className="icon-btn" onClick={onClick} aria-label={label}>
      {children}
    </button>
  )
}
