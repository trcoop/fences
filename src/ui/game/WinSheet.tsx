import { formatTime, type Timer } from '../../timer'
import type { Puzzle } from '../../engine/puzzle'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { puzzleName, puzzleSize } from '../meta'
import type { DailyNextOffer } from '../daily/useDailyNext'

interface Props {
  time: Timer
  newBest: boolean
  next: Puzzle | null
  onDismiss: () => void
  onBack: () => void
  onOpen: (id: string) => void
  /** For a daily: the next unsolved daily (same day first), in place of `next`. */
  daily?: DailyNextOffer | null
}

export function WinSheet({ time, newBest, next, onDismiss, onBack, onOpen, daily }: Props) {
  const upNext = daily ? daily.upNext : next && `${puzzleName(next)} ${puzzleSize(next)}`
  const goNext = daily ? daily.go : () => next && onOpen(next.id)
  return (
    <Sheet
      label="Puzzle solved"
      className="win"
      actions={
        <>
          <Button variant="ghost" onClick={onDismiss}>
            View board
          </Button>
          {upNext ? (
            <Button variant="primary" onClick={goNext} disabled={daily?.busy}>
              {daily?.busy ? 'Making…' : 'Next puzzle'}
            </Button>
          ) : (
            <Button variant="primary" onClick={onBack}>
              All puzzles
            </Button>
          )}
        </>
      }
    >
      <div className="win-badge" aria-hidden>
        <svg viewBox="0 0 24 24" width={28} height={28}>
          <path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2>Solved</h2>
      <p>
        One loop, every clue met. Nicely done.
        {time.tracked && time.ms > 0 && (
          <>
            <br />
            <strong>{formatTime(time.ms)}</strong>
            {time.aided && ' · with help'}
            {newBest && ' · New best'}
          </>
        )}
        {upNext && (
          <>
            <br />
            {daily?.failed ? `Couldn't make ${upNext}. Try again.` : `Up next: ${upNext}`}
          </>
        )}
        {daily && !upNext && (
          <>
            <br />
            All caught up on dailies.
          </>
        )}
      </p>
    </Sheet>
  )
}
