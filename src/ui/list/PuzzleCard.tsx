import type { Mark, Puzzle } from '../../engine/puzzle'
import type { Status } from '../../progress'
import { puzzleName } from '../meta'
import { StatusChip } from './StatusChip'
import { Thumb } from './Thumb'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  status: Status
  onOpen: (id: string) => void
}

export function PuzzleCard({ puzzle, marks, status, onOpen }: Props) {
  return (
    <button className={`card is-${status}`} onClick={() => onOpen(puzzle.id)}>
      <Thumb p={puzzle} marks={marks} />
      <span className="card-text">
        <strong>{puzzleName(puzzle.id)}</strong>
        <small>
          {puzzle.width} × {puzzle.height}
        </small>
      </span>
      <StatusChip status={status} />
    </button>
  )
}
