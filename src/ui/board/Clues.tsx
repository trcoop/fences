import { memo, useMemo } from 'react'
import type { Puzzle } from '../../engine/puzzle'

/** Clue numbers; finished ones (exactly enough lines) are dimmed. */
export const Clues = memo(function Clues({ puzzle, done }: { puzzle: Puzzle; done?: number[] }) {
  const { width: w } = puzzle
  const finished = useMemo(() => new Set(done), [done])
  return (
    <g className="clues">
      {puzzle.clues.map((c, i) =>
        c == null ? null : (
          // Centred by hand: browsers and fonts disagree on `dominant-baseline`.
          <text key={i} x={(i % w) + 0.5} y={Math.floor(i / w) + 0.5} dy="0.36em" className={finished.has(i) ? 'is-done' : undefined}>
            {c}
          </text>
        ),
      )}
    </g>
  )
})
