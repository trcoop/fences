import { BulbIcon, CheckCircleIcon, RedoIcon, RestartIcon, UndoIcon } from '../components/icons'
import { ToolButton } from './ToolButton'

interface Props {
  canEdit: boolean
  canRestart: boolean
  canUndo: boolean
  canRedo: boolean
  hintOn: boolean
  /** A soft glow on Hint, while a long pause offers one. */
  hintGlow?: boolean
  hintsLeft: number
  checksLeft: number
  onRestart: () => void
  onHint: () => void
  onCheck: () => void
  onUndo: () => void
  onRedo: () => void
}

/** Restart, Hint and Check; Undo and Redo last, under the right thumb. */
export function MainTools(p: Props) {
  return (
    <>
      <ToolButton label="Restart" onClick={p.onRestart} disabled={!p.canRestart}>
        <RestartIcon />
      </ToolButton>
      <ToolButton label="Hint" onClick={p.onHint} disabled={!p.canEdit} pressed={p.hintOn} glow={p.hintGlow} left={p.hintsLeft}>
        <BulbIcon />
      </ToolButton>
      <ToolButton label="Check" onClick={p.onCheck} disabled={!p.canEdit || p.checksLeft === 0} left={p.checksLeft}>
        <CheckCircleIcon />
      </ToolButton>
      <span className="tool-sep" aria-hidden />
      <ToolButton label="Undo" onClick={p.onUndo} disabled={!p.canUndo}>
        <UndoIcon />
      </ToolButton>
      <ToolButton label="Redo" onClick={p.onRedo} disabled={!p.canRedo}>
        <RedoIcon />
      </ToolButton>
    </>
  )
}
