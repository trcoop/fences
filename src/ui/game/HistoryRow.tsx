import { FitIcon, MinusIcon, PlusIcon, RedoIcon, UndoIcon } from '../components/icons'
import { ToolButton } from './ToolButton'

interface Props {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onFit: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

/** Undo and Redo, large; the view buttons small beside them. */
export function HistoryRow(props: Props) {
  return (
    <>
      <ToolButton label="Undo" onClick={props.onUndo} disabled={!props.canUndo}>
        <UndoIcon />
      </ToolButton>
      <ToolButton label="Redo" onClick={props.onRedo} disabled={!props.canRedo}>
        <RedoIcon />
      </ToolButton>
      <ToolButton label="Zoom out" onClick={props.onZoomOut} small fineOnly>
        <MinusIcon />
      </ToolButton>
      <ToolButton label="Zoom in" onClick={props.onZoomIn} small fineOnly>
        <PlusIcon />
      </ToolButton>
      <ToolButton label="Fit" onClick={props.onFit} small>
        <FitIcon />
      </ToolButton>
    </>
  )
}
