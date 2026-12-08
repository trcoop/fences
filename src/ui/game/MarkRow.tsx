import { CheckIcon, FlagIcon, LockIcon, UndoToIcon } from '../components/icons'
import { ToolButton } from './ToolButton'

interface Props {
  level: number
  onCheckpoint: () => void
  onRevert: () => void
  onKeep: () => void
  /** Present just after a correct check. */
  onLock?: () => void
  /** Present when there is a lock to go back to. */
  onToLock?: () => void
  onClose: () => void
}

/** The Mark menu: checkpoint and lock actions, in place of the action row. */
export function MarkRow(props: Props) {
  return (
    <>
      <ToolButton label="Checkpoint" onClick={props.onCheckpoint}>
        <FlagIcon />
      </ToolButton>
      <ToolButton label="Revert" onClick={props.onRevert} disabled={!props.level}>
        <UndoToIcon />
      </ToolButton>
      <ToolButton label="Keep" onClick={props.onKeep} disabled={!props.level}>
        <CheckIcon />
      </ToolButton>
      {props.onLock ? (
        <ToolButton label="Lock it in" onClick={props.onLock}>
          <LockIcon />
        </ToolButton>
      ) : (
        <ToolButton label="To lock" onClick={props.onToLock ?? (() => {})} disabled={!props.onToLock}>
          <LockIcon />
        </ToolButton>
      )}
      <button className="tray-close" onClick={props.onClose} aria-label="Close menu">
        ×
      </button>
    </>
  )
}
