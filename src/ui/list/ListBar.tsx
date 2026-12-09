import { ClockIcon, HelpIcon, SettingsIcon } from '../components/icons'
import { IconButton } from '../components/IconButton'
import { Logo } from '../components/Logo'

interface Props {
  onBests: () => void
  onHelp: () => void
  onSettings: () => void
}

/** The list's header: stays at the top while the puzzles scroll under it. */
export function ListBar({ onBests, onHelp, onSettings }: Props) {
  return (
    <header className="list-bar">
      <div className="list-bar-in">
        <Logo size={30} />
        <h1>Fences</h1>
        <IconButton label="Best times" onClick={onBests}>
          <ClockIcon />
        </IconButton>
        <IconButton label="How to play" onClick={onHelp}>
          <HelpIcon />
        </IconButton>
        <IconButton label="Settings" onClick={onSettings}>
          <SettingsIcon />
        </IconButton>
      </div>
    </header>
  )
}
