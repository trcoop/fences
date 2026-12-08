import { DIFFICULTIES, type Difficulty } from './engine/difficulty'
import type { Puzzle } from './engine/puzzle'
import { PREFIX, read, write } from './storage'

const KEY = `${PREFIX}best`

export interface Best {
  width: number
  height: number
  difficulty: Difficulty
  /** Fastest without hints or Check. */
  clean?: number
  /** Fastest with them. */
  aided?: number
}

/** By difficulty, then size. */
export function loadBests(): Best[] {
  try {
    const d: unknown = JSON.parse(read(KEY) ?? '[]')
    if (!Array.isArray(d)) return []
    const rank = (b: Best) => DIFFICULTIES.indexOf(b.difficulty)
    return (d as Best[])
      .filter((b) => b && rank(b) >= 0)
      .sort((a, b) => rank(a) - rank(b) || a.width * a.height - b.width * b.height)
  } catch {
    return []
  }
}

/** True if `ms` is a new best for this size, difficulty and kind of solve. */
export function recordBest(p: Puzzle, ms: number, aided: boolean): boolean {
  const { width, height, difficulty } = p
  if (!difficulty) return false
  const all = loadBests()
  let row = all.find((b) => b.width === width && b.height === height && b.difficulty === difficulty)
  if (!row) all.push((row = { width, height, difficulty }))
  const kind = aided ? 'aided' : 'clean'
  if (ms >= (row[kind] ?? Infinity)) return false
  row[kind] = ms
  return write(KEY, JSON.stringify(all))
}
