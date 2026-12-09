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
}

/** A compact pill for the toolbar's context line; the whole 44px row height is the target. */
export function Pill({ label, icon, onClick, text = label, level = 0, primary }: Props) {
  const cls = ['pill', level > 0 && `is-level ${levelClass(level)}`, primary && 'is-primary'].filter(Boolean).join(' ')
  return (
    <button className={cls} onClick={onClick} aria-label={text === label ? undefined : label} title={text === label ? undefined : label}>
      <span className="pill-face">
        {icon}
        {text !== null && <span>{text}</span>}
      </span>
    </button>
  )
}
