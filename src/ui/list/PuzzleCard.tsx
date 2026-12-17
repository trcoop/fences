import type { Mark, Puzzle } from '../../engine/puzzle'
import type { Status } from '../../progress'
import { TrashIcon } from '../components/icons'
import { puzzleName, puzzleSize } from '../meta'
import { countLines } from '../../progress'
import { useSolutionLines } from '../game/useSolutionLines'
import { StatusChip } from './StatusChip'
import { Thumb } from './Thumb'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  status: Status
  onOpen: (id: string) => void
  /** Under a level's heading the level goes without saying. */
  showLevel?: boolean
  /** Shown for the player's own puzzles. */
  onDelete?: (p: Puzzle) => void
}

export function PuzzleCard({ puzzle, marks, status, onOpen, showLevel = false, onDelete }: Props) {
  const total = useSolutionLines(puzzle)
  const name = `${puzzleName(puzzle)} ${puzzleSize(puzzle)}`
  return (
    <div className="card-wrap">
      <button className={`card is-${status}${onDelete ? ' has-delete' : ''}`} onClick={() => onOpen(puzzle.id)} aria-label={`${name}, ${status === 'progress' ? 'in progress' : status}`}>
        <Thumb p={puzzle} marks={marks} />
        <span className="card-text">
          <strong>{puzzleSize(puzzle)}</strong>
          {showLevel && <small>{puzzleName(puzzle)}</small>}
        </span>
        <StatusChip status={status} bar={status === 'progress' && total ? { lines: countLines(marks), total } : undefined} />
      </button>
      {onDelete && (
        <button className="card-delete" aria-label={`Delete ${name}`} onClick={() => onDelete(puzzle)}>
          <TrashIcon />
        </button>
      )}
    </div>
  )
}
