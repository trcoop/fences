import { memo, useMemo } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import type { Shade } from '../../engine/shading'
import { Clues } from './Clues'
import { markGroups } from './markGroups'
import { dotPath } from './paths'
import { Shades } from './Shades'
import { usePieceColors } from './usePieceColors'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  done?: number[]
  /** Checkpoint level per edge (see markLevels). */
  levels?: number[]
  pieceColors?: boolean
  /** Inside/outside notes, drawn under everything else. */
  shades?: Shade[]
}

export const BoardArt = memo(function BoardArt({ puzzle, marks, done, levels, pieceColors = false, shades }: Props) {
  const { width: w, height: h } = puzzle
  const dots = useMemo(() => dotPath(w, h), [w, h])
  const pieces = usePieceColors(w, h, marks, pieceColors)
  const groups = useMemo(() => markGroups(w, h, marks, levels, pieces), [w, h, marks, levels, pieces])
  return (
    <>
      <rect className="board-bg" x={-0.5} y={-0.5} width={w + 1} height={h + 1} rx={0.35} />
      {shades && <Shades w={w} shades={shades} />}
      <Clues puzzle={puzzle} done={done} />
      <path className="dots" d={dots} />
      {groups
        .filter((g) => g.mark === 2)
        .map((g) => (
          <path key={`x${g.cls}`} className={`xs ${g.cls}`} d={g.d} />
        ))}
      {groups
        .filter((g) => g.mark === 1)
        .map((g) => (
          <path key={`l${g.cls}`} className={`lines ${g.cls}`} d={g.d} />
        ))}
    </>
  )
})
