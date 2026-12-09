import { DIFFICULTY_LABEL } from '../../engine/difficulty'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import type { GenState } from '../generation'

interface Props {
  state: Exclude<GenState, { kind: 'idle' }>
  onCancel: () => void
  onRetry: () => void
}

/** Progress while a puzzle is made, with cancel; or what went wrong. */
export function GenerateSheet({ state, onCancel, onRetry }: Props) {
  if (state.kind === 'error')
    return (
      <Sheet
        label="Couldn't make the puzzle"
        blocking
        actions={
          <>
            <Button variant="ghost" onClick={onCancel}>
              Close
            </Button>
            <Button variant="primary" onClick={onRetry}>
              Try again
            </Button>
          </>
        }
      >
        <h2>Couldn't make the puzzle</h2>
        <p>{state.message}</p>
      </Sheet>
    )

  const pct = Math.round(state.fraction * 100)
  return (
    <Sheet
      label="Making your puzzle"
      blocking
      actions={
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      }
    >
      <h2>Making your puzzle</h2>
      <p>
        {DIFFICULTY_LABEL[state.difficulty]} · {state.width} × {state.height}
        {state.attempt > 1 && ' · trying another loop'}
      </p>
      <div className="gen-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span style={{ transform: `scaleX(${state.fraction})` }} />
      </div>
    </Sheet>
  )
}
