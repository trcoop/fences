import type { Difficulty } from './difficulty'

/** 0 = empty, 1 = line, 2 = x (known not a line). */
export type Mark = 0 | 1 | 2

export interface Puzzle {
  id: string
  width: number
  height: number
  /** Row-major, one entry per cell; null means no clue. */
  clues: (number | null)[]
  /** Set for generated and built-in puzzles. */
  difficulty?: Difficulty
}
