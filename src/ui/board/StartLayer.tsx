import { memo } from 'react'
import { edgeInfo } from '../../engine/board'
import type { CheckpointStart } from '../../engine/checkpointStarts'
import { levelClass } from './markGroups'

/** Where trials began: each open checkpoint's first move, and a brief ghost after a revert. */
export interface StartMarks {
  open: CheckpointStart[]
  /** Where the trial just reverted began (shown for a moment, not saved). */
  ghost: number[]
}

const HALF = 0.21

function Halo({ w, h, edge, cls }: { w: number; h: number; edge: number; cls: string }) {
  const { dir, x, y } = edgeInfo(w, h, edge)
  const long = 1 + 2 * HALF - 0.1
  return dir === 'h' ? (
    <rect className={cls} x={x - HALF + 0.05} y={y - HALF} width={long} height={2 * HALF} rx={HALF} />
  ) : (
    <rect className={cls} x={x - HALF} y={y - HALF + 0.05} width={2 * HALF} height={long} rx={HALF} />
  )
}

/** The level's number in a small tab beside the edge, inside the board, clear of the clue. */
function Badge({ w, h, edge, level }: { w: number; h: number; edge: number; level: number }) {
  const { dir, x, y } = edgeInfo(w, h, edge)
  const off = 0.29, along = 0.2
  const [cx, cy] = dir === 'h' ? [x + along, y === 0 ? y + off : y - off] : [x === 0 ? x + off : x - off, y + along]
  return (
    <g className={`start-badge ${levelClass(level)}`}>
      <circle cx={cx} cy={cy} r={0.16} />
      <text x={cx} y={cy} dy="0.36em">
        {level}
      </text>
    </g>
  )
}

/** Drawn under the marks; never takes a touch. */
export const StartLayer = memo(function StartLayer({ w, h, starts }: { w: number; h: number; starts: StartMarks }) {
  const { open, ghost } = starts
  if (!open.length && !ghost.length) return null
  return (
    <g className="start-layer" aria-hidden="true">
      {ghost.map((e) => (
        <Halo key={`g${e}`} w={w} h={h} edge={e} cls="start-ghost" />
      ))}
      {open.map(({ edge, level }) => (
        <Halo key={`o${edge}`} w={w} h={h} edge={edge} cls={`start-halo ${levelClass(level)}`} />
      ))}
      {open.map(({ edge, level }, i) =>
        open.findIndex((s) => s.level === level) === i ? <Badge key={`b${edge}`} w={w} h={h} edge={edge} level={level} /> : null,
      )}
    </g>
  )
})
