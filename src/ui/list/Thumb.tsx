import { useMemo } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { dotPath, linePath } from '../board/paths'

/** Big boards show every few dots, so the thumbnail stays a grid, not a grey block. */
const MAX_DOTS = 16

export function Thumb({ p, marks }: { p: Puzzle; marks: Mark[] }) {
  const { width: w, height: h } = p
  const step = Math.ceil(Math.max(w, h) / MAX_DOTS)
  const dots = useMemo(() => dotPath(w, h, step), [w, h, step])
  const lines = linePath(w, h, marks, 1)
  const pad = 0.6 * step
  return (
    <svg className="thumb" viewBox={`${-pad} ${-pad} ${w + 2 * pad} ${h + 2 * pad}`} aria-hidden>
      <path className="thumb-dots" d={dots} strokeWidth={Math.max(0.16, w / 40)} />
      <path className="thumb-lines" d={lines} strokeWidth={Math.max(0.22, w / 26)} />
    </svg>
  )
}
