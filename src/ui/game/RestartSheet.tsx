import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'

interface Props {
  checkpoints: number
  /** Shading is cleared too, and undo does not bring it back. */
  shaded: boolean
  onCancel: () => void
  onRestart: () => void
}

/** Asks before clearing the board. Restart stays undoable either way. */
export function RestartSheet({ checkpoints, shaded, onCancel, onRestart }: Props) {
  return (
    <Sheet
      label="Restart puzzle"
      onClose={onCancel}
      actions={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onRestart}>
            Restart
          </Button>
        </>
      }
    >
      <h2>Restart this puzzle?</h2>
      <p>
        Clears every mark{checkpoints > 0 ? ' and checkpoint' : ''}. You can still undo it.
        {shaded && ' Shading is cleared for good.'}
      </p>
    </Sheet>
  )
}
