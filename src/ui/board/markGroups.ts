import type { Mark } from '../../engine/puzzle'
import { linePath } from './paths'

export const LEVEL_COLORS = 4
export const PIECE_COLORS = 8

/** Colour class for marks made after checkpoint `level` (cycling through the level palette). */
export const levelClass = (level: number) => (level > 0 ? `lv${((level - 1) % LEVEL_COLORS) + 1}` : '')

export interface MarkGroup {
  mark: Mark
  cls: string
  d: string
}

/**
 * Lines and crosses grouped by colour. With piece colours on, those colours always
 * show (a checkpoint never hides them). With them off, marks made after a checkpoint
 * take that checkpoint's colour.
 */
export function markGroups(w: number, h: number, marks: Mark[], levels: number[] | undefined, pieces: number[] | undefined): MarkGroup[] {
  const cls = new Array<string>(marks.length).fill('')
  if (pieces) pieces.forEach((c, e) => c >= 0 && (cls[e] = `pc${c}`))
  else levels?.forEach((l, e) => (cls[e] = levelClass(l)))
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
