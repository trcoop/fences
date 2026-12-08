interface Props {
  /** Null if the puzzle has no single answer to check against. */
  correct: boolean | null
  onLock: () => void
  /** Present when there is a lock to go back to. */
  onToLock?: () => void
  onClose: () => void
}

const TEXT = { true: 'All correct', false: 'Something’s wrong', null: 'Can’t be checked' }

/** What Check found, with the one thing to do next. Never says which marks. */
export function CheckResult({ correct, onLock, onToLock, onClose }: Props) {
  return (
    <div className="toolbar tray" role="status">
      <strong className={correct === false ? 'tray-text is-bad' : 'tray-text'}>{TEXT[`${correct}`]}</strong>
      {correct && (
        <button className="cp-btn primary" onClick={onLock}>
          Lock it in
        </button>
      )}
      {correct === false && onToLock && (
        <button className="cp-btn primary" onClick={onToLock}>
          Go back to lock
        </button>
      )}
      <button className="tray-close" onClick={onClose} aria-label="Dismiss">
        ×
      </button>
    </div>
  )
}
