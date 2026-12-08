import { BulbIcon, CheckCircleIcon, FitIcon, FlagIcon, MinusIcon, PlusIcon, RedoIcon, UndoIcon } from '../components/icons'
import { ToolButton } from './ToolButton'

interface Props {
  canUndo: boolean
  canRedo: boolean
  canEdit: boolean
  onUndo: () => void
  onRedo: () => void
  onCheckpoint: () => void
  onCheck: () => void
  onFit: () => void
  onZoomIn: () => void
  onZoomOut: () => void
  onHint: () => void
  hintOn: boolean
  hintsLeft: number
  checksLeft: number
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
      <ToolButton label="Checkpoint" onClick={props.onCheckpoint} disabled={!props.canEdit}>
        <FlagIcon />
      </ToolButton>
      <ToolButton label="Check" onClick={props.onCheck} disabled={!props.canEdit || props.checksLeft === 0} left={props.checksLeft}>
        <CheckCircleIcon />
      </ToolButton>
      <ToolButton label="Hint" onClick={props.onHint} disabled={!props.canEdit} pressed={props.hintOn} left={props.hintsLeft}>
        <BulbIcon />
      </ToolButton>
      <ToolButton label="Zoom out" onClick={props.onZoomOut} fineOnly>
        <MinusIcon />
      </ToolButton>
      <ToolButton label="Zoom in" onClick={props.onZoomIn} fineOnly>
        <PlusIcon />
      </ToolButton>
      <ToolButton label="Fit" onClick={props.onFit}>
        <FitIcon />
      </ToolButton>
    </nav>
  )
}
