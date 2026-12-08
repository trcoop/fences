import { memo, useMemo } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { Clues } from './Clues'
import { dotPath, linePath } from './paths'

export const BoardArt = memo(function BoardArt({ puzzle, marks }: { puzzle: Puzzle; marks: Mark[] }) {
  const { width: w, height: h } = puzzle
  const dots = useMemo(() => dotPath(w, h), [w, h])
  return (
    <>
      <rect className="board-bg" x={-0.5} y={-0.5} width={w + 1} height={h + 1} rx={0.35} />
      <Clues puzzle={puzzle} />
      <path className="dots" d={dots} />
      <path className="xs" d={linePath(w, h, marks, 2)} />
      <path className="lines" d={linePath(w, h, marks, 1)} />
    </>
  )
})
