import { FitIcon, RedoIcon, RestartIcon, UndoIcon } from '../components/icons'
import { ToolButton } from './ToolButton'

interface Props {
  canUndo: boolean
  canRedo: boolean
  canRestart: boolean
  onUndo: () => void
  onRedo: () => void
  onFit: () => void
  onRestart: () => void
}

export function Toolbar(props: Props) {
  return (
    <nav className="toolbar" aria-label="Board tools">
      <ToolButton label="Undo" onClick={props.onUndo} disabled={!props.canUndo}>
        <UndoIcon />
      </ToolButton>
      <ToolButton label="Redo" onClick={props.onRedo} disabled={!props.canRedo}>
        <RedoIcon />
      </ToolButton>
      <ToolButton label="Fit" onClick={props.onFit}>
        <FitIcon />
      </ToolButton>
      <ToolButton label="Restart" onClick={props.onRestart} disabled={!props.canRestart}>
        <RestartIcon />
      </ToolButton>
    </nav>
  )
}
