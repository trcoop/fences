/** Loop lengths (lines in the solution) remembered per puzzle, so lists don't solve boards again. */
const KEY = 'fences.loopLengths'

function read(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

export const savedLoopLength = (id: string): number | null => read()[id] ?? null

export function saveLoopLength(id: string, n: number): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: n }))
  } catch {
    /* full or unavailable: it is just recomputed next time */
  }
}
