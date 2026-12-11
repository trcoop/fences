import type { ReactNode } from 'react'

interface Props {
  label: string
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
  /** A soft glow to draw the eye. */
  glow?: boolean
  /** How many are left; not shown when unlimited. */
  left?: number
  children: ReactNode
}

/** A main toolbar button: icon over a short label, with an optional count. */
export function ToolButton({ label, onClick, disabled, pressed, glow, left, children }: Props) {
  const counted = left !== undefined && Number.isFinite(left)
  return (
    <button className={glow ? 'tool is-glow' : 'tool'} onClick={onClick} disabled={disabled} aria-label={counted ? `${label}, ${left} left` : label} aria-pressed={pressed}>
      <span className="tool-icon">
        {children}
        {counted && <b className="tool-count">{left}</b>}
      </span>
      <span className="tool-label">{label}</span>
    </button>
  )
}
