/** In place of the subtitle when moves can't be saved: the board itself never moves for it. */
export function UnsavedNote() {
  return (
    <span className="unsaved-note" role="status">
      Not saved: storage is full
    </span>
  )
}
