import type { Mark, Puzzle } from '../../engine/puzzle'
import { ChevronIcon } from '../components/icons'
import { puzzleName, puzzleSize } from '../meta'
import { StatusChip } from './StatusChip'
import { Thumb } from './Thumb'

export function ResumeCard({ puzzle, marks, onOpen }: { puzzle: Puzzle; marks: Mark[]; onOpen: (id: string) => void }) {
  return (
    <button className="resume" onClick={() => onOpen(puzzle.id)}>
      <Thumb p={puzzle} marks={marks} />
      <span className="resume-text">
        <small>Continue</small>
        <strong>
          {puzzleName(puzzle)} {puzzleSize(puzzle)}
        </strong>
      </span>
      <StatusChip status="progress" puzzle={puzzle} marks={marks} />
      <ChevronIcon />
    </button>
  )
}
