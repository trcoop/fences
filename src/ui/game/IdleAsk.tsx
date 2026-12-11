interface Props {
  onYes: () => void
  onNo: () => void
  onNever: () => void
}

/** After a long pause on the first Beginner board, in the context line so nothing covers the board; see useIdleHint. */
export function IdleAsk({ onYes, onNo, onNever }: Props) {
  return (
    <div className="x-tip idle-ask" role="status">
      <span>Would you like a hint?</span>
      <button className="is-primary" onClick={onYes}>
        Yes
      </button>
      <button onClick={onNo}>No</button>
      <button onClick={onNever}>Don’t show me again</button>
    </div>
  )
}
