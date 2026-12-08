import type { Puzzle } from '../../engine/puzzle'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { puzzleName, puzzleSize } from '../meta'

interface Props {
  next: Puzzle | null
  onDismiss: () => void
  onBack: () => void
  onOpen: (id: string) => void
}

export function WinSheet({ next, onDismiss, onBack, onOpen }: Props) {
  return (
    <Sheet
      label="Puzzle solved"
      actions={
        <>
          <Button variant="ghost" onClick={onDismiss}>
            View board
          </Button>
          {next ? (
            <Button variant="primary" onClick={() => onOpen(next.id)}>
              Next: {puzzleName(next)} {puzzleSize(next)}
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
      <p>One loop, every clue met. Nicely done.</p>
    </Sheet>
  )
}
