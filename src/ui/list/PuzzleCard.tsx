import type { Mark, Puzzle } from '../../engine/puzzle'
import type { Status } from '../../progress'
import { TrashIcon } from '../components/icons'
import { puzzleName, puzzleSize } from '../meta'
import { StatusChip } from './StatusChip'
import { Thumb } from './Thumb'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  status: Status
  onOpen: (id: string) => void
  /** Shown for the player's own puzzles. */
  onDelete?: (p: Puzzle) => void
}

export function PuzzleCard({ puzzle, marks, status, onOpen, onDelete }: Props) {
  return (
    <div className="card-wrap">
      <button className={`card is-${status}${onDelete ? ' has-delete' : ''}`} onClick={() => onOpen(puzzle.id)}>
        <Thumb p={puzzle} marks={marks} />
        <span className="card-text">
          <strong>{puzzleName(puzzle)}</strong>
          <small>{puzzleSize(puzzle)}</small>
        </span>
        <StatusChip status={status} />
      </button>
      {onDelete && (
        <button className="card-delete" aria-label={`Delete ${puzzleName(puzzle)} ${puzzleSize(puzzle)}`} onClick={() => onDelete(puzzle)}>
          <TrashIcon />
        </button>
      )}
    </div>
  )
}
