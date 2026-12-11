/** Above a lesson board: says it's the player's turn and what to tap, or that the step is done. */
export function TurnCue({ say, done, nudge, next }: { say: string | null; done: boolean; nudge: boolean; next: string }) {
  if (done)
    return (
      <p className="tut-cue is-done" role="status">
        <strong>Done!</strong> Tap {next}.
      </p>
    )
  if (!say) return null
  return (
    <p className={`tut-cue${nudge ? ' is-nudge' : ''}`} role="status">
      <strong>Your turn</strong> {say}
    </p>
  )
}
