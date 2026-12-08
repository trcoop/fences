import type { ReactNode } from 'react'
import { BackIcon } from './icons'
import { IconButton } from './IconButton'

interface Props {
  title: string
  subtitle: ReactNode
  backLabel: string
  onBack: () => void
  /** Optional button on the right. */
  action?: ReactNode
}

/** Screen header: back button, centred title and subtitle. */
export function TopBar({ title, subtitle, backLabel, onBack, action }: Props) {
  return (
    <header className="topbar">
      <IconButton label={backLabel} onClick={onBack}>
        <BackIcon />
      </IconButton>
      <div className="title">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action ?? <span className="topbar-spacer" />}
    </header>
  )
}
