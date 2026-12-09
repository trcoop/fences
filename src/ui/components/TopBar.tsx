import type { ReactNode } from 'react'
import { BackIcon } from './icons'
import { IconButton } from './IconButton'

interface Props {
  title: string
  subtitle: ReactNode
  backLabel: string
  onBack: () => void
  /** Optional buttons on the right. */
  action?: ReactNode
}

/** Screen header: back button, centred title and subtitle, and optional buttons on the right. */
export function TopBar({ title, subtitle, backLabel, onBack, action }: Props) {
  return (
    <header className="topbar">
      <div className="topbar-side">
        <IconButton label={backLabel} onClick={onBack}>
          <BackIcon />
        </IconButton>
      </div>
      <div className="title">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="topbar-side is-end">{action}</div>
    </header>
  )
}
