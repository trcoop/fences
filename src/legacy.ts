import { grade } from './engine/grade'
import { LEGACY_PUZZLES } from './legacyPuzzles'
import { addGenerated, generatedPuzzles } from './library'
import { RETIRED_PUZZLES } from './retiredPuzzles'
import { storageKey } from './storage'

function hasProgress(id: string): boolean {
  try {
    return localStorage.getItem(storageKey(id)) !== null
  } catch {
    return false
  }
}

/** Moves any first-release or since-replaced built-in puzzle the player had started into "Your puzzles". */
export function restoreLegacyPuzzles(): void {
  for (const p of [...LEGACY_PUZZLES, ...RETIRED_PUZZLES]) {
    if (!hasProgress(p.id) || generatedPuzzles().some((q) => q.id === p.id)) continue
    addGenerated({ ...p, difficulty: p.difficulty ?? grade(p)?.difficulty ?? 'expert' })
  }
}
