import type { Difficulty } from './difficulty'
import { generate, GenerateError, type GenerateProgress } from './generate'
import type { Puzzle } from './puzzle'

/** One daily puzzle per level: small enough for a coffee break. */
export interface DailySpec {
  difficulty: Difficulty
  size: number
}

export const DAILY_SPECS: DailySpec[] = [
  { difficulty: 'beginner', size: 7 },
  { difficulty: 'easy', size: 7 },
  { difficulty: 'medium', size: 7 },
  { difficulty: 'hard', size: 10 },
  { difficulty: 'expert', size: 10 },
]

/** The device-local calendar date, YYYY-MM-DD. */
export function dateKey(d: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** FNV-1a: a stable 32-bit hash, the same on every device. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

/** The generator seed for a date and level; `attempt` moves on if a seed can't make one. */
export const dailySeed = (date: string, d: Difficulty, attempt = 0) => hash(`fences-daily:${date}:${d}:${attempt}`)

export const dailyId = (date: string, d: Difficulty) => `d-${date}-${d}`

/** The date of a daily puzzle's id, or null for any other puzzle. */
export function dailyDateOf(id: string): string | null {
  const m = id.match(/^d-(\d{4}-\d{2}-\d{2})-[a-z]+$/)
  return m ? m[1] : null
}

const ATTEMPTS = 8

/** The day's puzzle for one level: deterministic, so everyone gets the same one. */
export function makeDaily(date: string, spec: DailySpec, onProgress?: (p: GenerateProgress) => void): Puzzle {
  const { difficulty, size } = spec
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      const p = generate({ width: size, height: size, difficulty, seed: dailySeed(date, difficulty, attempt), onProgress })
      return { ...p, id: dailyId(date, difficulty) }
    } catch (e) {
      if (!(e instanceof GenerateError)) throw e
    }
  }
  throw new GenerateError(`Couldn't make today's ${difficulty} puzzle.`)
}
