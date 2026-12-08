import { linePieces } from '../../engine/aids'
import type { Mark } from '../../engine/puzzle'
import { linePath } from './paths'

export const LEVEL_COLORS = 4
export const PIECE_COLORS = 6

/** Colour class for marks made after checkpoint `level` (cycling through the level palette). */
export const levelClass = (level: number) => (level > 0 ? `lv${((level - 1) % LEVEL_COLORS) + 1}` : '')

export interface MarkGroup {
  mark: Mark
  cls: string
  d: string
}

/**
 * Lines and crosses grouped by colour. Marks made after a checkpoint take that
 * checkpoint's colour. Piece colours apply only while there is no checkpoint,
 * so the two never mix.
 */
export function markGroups(w: number, h: number, marks: Mark[], levels: number[] | undefined, pieces: boolean): MarkGroup[] {
  const cls = new Array<string>(marks.length).fill('')
  const hasLevels = levels?.some((l) => l > 0)
  if (levels && hasLevels) levels.forEach((l, e) => (cls[e] = levelClass(l)))
  else if (pieces) linePieces(w, h, marks).forEach((piece, i) => piece.forEach((e) => (cls[e] = `pc${i % PIECE_COLORS}`)))
  const groups = new Map<string, Mark[]>()
  marks.forEach((m, e) => {
    if (m === 0) return
    const k = `${m}|${cls[e]}`
    let only = groups.get(k)
    if (!only) groups.set(k, (only = new Array<Mark>(marks.length).fill(0)))
    only[e] = m
  })
  return [...groups].map(([k, only]) => {
    const [m, c] = k.split('|')
    const mark = Number(m) as Mark
    return { mark, cls: c, d: linePath(w, h, only, mark) }
  })
}
