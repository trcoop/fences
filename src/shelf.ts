import type { Status } from './progress'
import { PREFIX, read, write } from './storage'

/** How the puzzle list is arranged: what to play next first, and which groups are open. */

const RANK: Record<Status, number> = { progress: 0, new: 1, solved: 2 }

/** In progress first, then new, then solved; otherwise the order is kept. */
export const playOrder = <T extends { status: Status }>(rows: T[]): T[] =>
  rows
    .map((r, i) => [r, i] as const)
    .sort(([a, i], [b, j]) => RANK[a.status] - RANK[b.status] || i - j)
    .map(([r]) => r)

const GROUPS_KEY = `${PREFIX}list-groups`

function loadGroups(): Record<string, boolean> {
  try {
    const d: unknown = JSON.parse(read(GROUPS_KEY) ?? '{}')
    return d && typeof d === 'object' && !Array.isArray(d) ? (d as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

/** Whether a list group is open; `fallback` until the player opens or closes it. */
export function groupOpen(id: string, fallback: boolean): boolean {
  const v = loadGroups()[id]
  return typeof v === 'boolean' ? v : fallback
}

export function setGroupOpen(id: string, open: boolean): void {
  write(GROUPS_KEY, JSON.stringify({ ...loadGroups(), [id]: open }))
}
