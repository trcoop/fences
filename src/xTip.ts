import type { Mark } from './engine/puzzle'

/** Lines drawn, with no x at all, before the one-time tip about x's. */
export const X_TIP_LINES = 8

/** Whether a puzzle's marks call for the x tip: plenty of lines, not a single x, and never shown before. */
export function wantsXTip(marks: Mark[], seen: boolean): boolean {
  if (seen) return false
  let lines = 0
  for (const m of marks) {
    if (m === 2) return false
    if (m === 1) lines++
  }
  return lines >= X_TIP_LINES
}
