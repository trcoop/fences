import type { Puzzle } from './engine/puzzle'
import { seedStats, type Solve } from './stats'
import { loadGame } from './storage'
import { loadTimer } from './timer'

/**
 * Counts puzzles solved before stats existed, from their saved progress.
 * Old saves can't tell a hint from a Check, so any help counts as a hint.
 */
export function seedStatsFrom(puzzles: Puzzle[]): void {
  seedStats(() =>
    puzzles.flatMap((p): Solve[] => {
      const { game, solved } = loadGame(p)
      if (!solved) return []
      const t = loadTimer(p, game)
      return [{ id: p.id, difficulty: p.difficulty, ms: t.ms, timed: t.tracked && t.done, hinted: t.hinted ?? t.aided }]
    }),
  )
}
