import { levelClass } from '../board/markGroups'

interface Props {
  level: number
  onReturn: () => void
  onKeep: () => void
}

/** Shown while a checkpoint is open: its colour, and return or keep in one tap. */
export function CheckpointBar({ level, onReturn, onKeep }: Props) {
  return (
    <div className="cp-bar" role="group" aria-label={`Checkpoint ${level}`}>
      <span className={`cp-swatch ${levelClass(level)}`} aria-hidden />
      <span className="cp-label">
        Checkpoint {level}
      </span>
      <button className="cp-btn" onClick={onReturn}>
        Return
      </button>
      <button className="cp-btn primary" onClick={onKeep}>
        Keep
      </button>
    </div>
  )
}
