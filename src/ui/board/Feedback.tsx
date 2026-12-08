import { memo } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { edgeInfo } from '../../engine/board'
import { edgeMidpoint } from './paths'

interface Props {
  puzzle: Puzzle
  /** Clue cells, dots and loop edges to mark as impossible. */
  cells: number[]
  dots: number[]
  loop: number[]
  /** Marks that disagree with the solution (from a mistake check). */
  wrong?: number[]
}

/** Marks for impossible states (a dashed ring around a clue or dot, a dashed trace over a loop) and for wrong marks. */
export const Feedback = memo(function Feedback({ puzzle, cells, dots, loop, wrong = [] }: Props) {
  const { width: w, height: h } = puzzle
  let loopPath = ''
  for (const e of loop) {
    const { dir, x, y } = edgeInfo(w, h, e)
    loopPath += dir === 'h' ? `M${x} ${y}h1` : `M${x} ${y}v1`
  }
  return (
    <g className="feedback" aria-hidden="true">
      {cells.map((c) => (
        <rect key={`c${c}`} className="bad-cell" x={(c % w) + 0.14} y={Math.floor(c / w) + 0.14} width={0.72} height={0.72} rx={0.18} />
      ))}
      {dots.map((d) => (
        <circle key={`d${d}`} className="bad-dot" cx={d % (w + 1)} cy={Math.floor(d / (w + 1))} r={0.25} />
      ))}
      {loopPath && <path className="bad-loop" d={loopPath} />}
      {wrong.map((e) => {
        const { x, y } = edgeMidpoint(w, h, e)
        return <circle key={`w${e}`} className="wrong" cx={x} cy={y} r={0.26} />
      })}
    </g>
  )
})
