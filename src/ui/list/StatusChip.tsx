import type { Mark, Puzzle } from '../../engine/puzzle'
import { countLines, type Status } from '../../progress'
import { CheckIcon } from '../components/icons'
import { ProgressBar } from '../game/ProgressBar'
import { useSolutionLines } from '../game/useSolutionLines'

/** A started puzzle: a bar of how far along it is, or the plain label until the loop's length is known. */
function StartedChip({ puzzle, marks }: { puzzle: Puzzle; marks: Mark[] }) {
  const total = useSolutionLines(puzzle)
  return total ? <ProgressBar lines={countLines(marks)} total={total} /> : <span className="chip progress">In progress</span>
}

/** Pass the puzzle and its marks and an unfinished puzzle shows a progress bar. */
export function StatusChip({ status, puzzle, marks }: { status: Status; puzzle?: Puzzle; marks?: Mark[] }) {
  if (status === 'solved')
    return (
      <span className="chip solved">
        <CheckIcon /> Solved
      </span>
    )
  if (status === 'progress') return puzzle && marks ? <StartedChip puzzle={puzzle} marks={marks} /> : <span className="chip progress">In progress</span>
  return <span className="chip">New</span>
}
