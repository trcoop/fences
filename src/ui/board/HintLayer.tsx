import { memo } from 'react'
import { edgeInfo } from '../../engine/board'
import type { Box, Placement } from '../../engine/hints/types'
import { DotNumbers } from './DotNumbers'
import { edgeMidpoint } from './paths'
import { SectionOutline } from './SectionOutline'

/** What a hint step draws on the board (board units). */
export interface HintMarks {
  /** Soft frame around where to look. */
  frame?: Box
  cells?: number[]
  dots?: number[]
  /** Dots of a walled-off section, drawn with an outline around them. */
  section?: number[]
  /** Dots to count, numbered 1, 2, 3… in this order. */
  numbers?: number[]
  /** A chain's path, dot to dot. */
  trail?: number[]
  /** Existing marks the reasoning uses. */
  reasons?: number[]
  /** Marks the step would place (drawn as ghosts). */
  ghosts?: Placement[]
  /** Assumed marks in a 50/50 (drawn in their own colour). */
  assumed?: Placement[]
  /** Sides to tap next (lessons): a soft glow, stronger when `pulseStrong`. */
  pulse?: number[]
  /** Cells to shade next (lessons), with the same glow. */
  pulseCells?: number[]
  pulseStrong?: boolean
  /** What breaks at the end of a 50/50. */
  bad?: { cells: number[]; dots: number[]; edges: number[] }
}

function segs(w: number, h: number, edges: number[]): string {
  let d = ''
  for (const e of edges) {
    const { dir, x, y } = edgeInfo(w, h, e)
    d += dir === 'h' ? `M${x} ${y}h1` : `M${x} ${y}v1`
  }
  return d
}

function crosses(w: number, h: number, edges: number[]): string {
  let d = ''
  const r = 0.1
  for (const e of edges) {
    const { x, y } = edgeMidpoint(w, h, e)
    d += `M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}`
  }
  return d
}

function Ghosts({ w, h, list, cls }: { w: number; h: number; list: Placement[]; cls: string }) {
  const lines = list.filter((p) => p.mark === 1).map((p) => p.edge)
  const xs = list.filter((p) => p.mark === 2).map((p) => p.edge)
  const clears = list.filter((p) => p.mark === 0).map((p) => p.edge)
  return (
    <g className={cls}>
      {lines.length > 0 && <path className="ghost-line" d={segs(w, h, lines)} />}
      {xs.length > 0 && <path className="ghost-x" d={crosses(w, h, xs)} />}
      {clears.map((e) => {
        const { x, y } = edgeMidpoint(w, h, e)
        return <circle key={e} className="ghost-clear" cx={x} cy={y} r={0.28} />
      })}
    </g>
  )
}

/** Highlights for a hint: never takes a touch, so the board stays playable under it. */
export const HintLayer = memo(function HintLayer({ w, h, marks }: { w: number; h: number; marks: HintMarks }) {
  const { frame, section, cells = [], dots = [], numbers = [], trail = [], reasons = [], ghosts = [], assumed = [], bad, pulse = [], pulseCells = [], pulseStrong } = marks
  const pad = 0.32
  return (
    <g className="hint-layer" aria-hidden="true">
      {frame && (
        <rect
          className="hint-frame"
          x={frame.x0 - pad}
          y={frame.y0 - pad}
          width={frame.x1 - frame.x0 + 2 * pad}
          height={frame.y1 - frame.y0 + 2 * pad}
          rx={0.3}
        />
      )}
      {section && <SectionOutline w={w} dots={section} />}
      {cells.map((c) => (
        <rect key={`c${c}`} className="hint-cell" x={(c % w) + 0.08} y={Math.floor(c / w) + 0.08} width={0.84} height={0.84} rx={0.16} />
      ))}
      {trail.length > 1 && (
        <path className="hint-trail" d={'M' + trail.map((d) => `${d % (w + 1)} ${Math.floor(d / (w + 1))}`).join('L')} />
      )}
      {reasons.length > 0 && <path className="hint-reason" d={segs(w, h, reasons)} />}
      {pulse.length > 0 && <path className={`hint-pulse${pulseStrong ? ' is-strong' : ''}`} d={segs(w, h, pulse)} />}
      {pulseCells.map((c) => (
        <rect key={`p${c}`} className={`hint-pulse is-cell${pulseStrong ? ' is-strong' : ''}`} x={(c % w) + 0.14} y={Math.floor(c / w) + 0.14} width={0.72} height={0.72} rx={0.14} />
      ))}
      {dots.map((d) => (
        <circle key={`d${d}`} className="hint-dot" cx={d % (w + 1)} cy={Math.floor(d / (w + 1))} r={0.2} />
      ))}
      <Ghosts w={w} h={h} list={assumed} cls="hint-assumed" />
      <Ghosts w={w} h={h} list={ghosts} cls="hint-ghosts" />
      {bad && (
        <g className="feedback">
          {bad.cells.map((c) => (
            <rect key={`b${c}`} className="bad-cell" x={(c % w) + 0.14} y={Math.floor(c / w) + 0.14} width={0.72} height={0.72} rx={0.18} />
          ))}
          {bad.dots.map((d) => (
            <circle key={`bd${d}`} className="bad-dot" cx={d % (w + 1)} cy={Math.floor(d / (w + 1))} r={0.25} />
          ))}
          {bad.edges.length > 0 && <path className="bad-loop" d={segs(w, h, bad.edges)} />}
        </g>
      )}
      {numbers.length > 0 && <DotNumbers w={w} dots={numbers} />}
    </g>
  )
})
