import type { ReactNode } from 'react'
import { levelClass } from '../board/markGroups'

interface Props {
  label: string
  icon: ReactNode
  onClick: () => void
  /** Text shown instead of the label (the label still names it for screen readers). */
  text?: ReactNode
  /** Takes the colour of this checkpoint level. */
  level?: number
  primary?: boolean
  disabled?: boolean
  /** Goes when even icons alone don't fit the line: 1 first, then 2. */
  drop?: 1 | 2
}

/** A compact pill for the toolbar's context line; the whole 44px row height is the target. */
export function Pill({ label, icon, onClick, text = label, level = 0, primary, disabled, drop }: Props) {
  const cls = ['pill', text === null && 'is-icon', level > 0 && `is-level ${levelClass(level)}`, primary && 'is-primary', drop && `drop-${drop}`].filter(Boolean).join(' ')
  return (
    <button className={cls} onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <span className="pill-face">
        {icon}
        {text !== null && <span>{text}</span>}
      </span>
    </button>
  )
}
