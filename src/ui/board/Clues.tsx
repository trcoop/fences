import { memo } from 'react'
import type { Puzzle } from '../../engine/puzzle'

export const Clues = memo(function Clues({ puzzle }: { puzzle: Puzzle }) {
  const { width: w } = puzzle
  return (
    <g className="clues">
      {puzzle.clues.map((c, i) =>
        c == null ? null : (
          <text key={i} x={(i % w) + 0.5} y={Math.floor(i / w) + 0.5}>
            {c}
          </text>
        ),
      )}
    </g>
  )
})
