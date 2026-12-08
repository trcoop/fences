import { grade } from './engine/grade'
import { LEGACY_PUZZLES } from './legacyPuzzles'
import { addGenerated, generatedPuzzles } from './library'
import { storageKey } from './storage'

function hasProgress(id: string): boolean {
  try {
    return localStorage.getItem(storageKey(id)) !== null
  } catch {
    return false
  }
}

/** Moves any first-release puzzle the player had started into "Your puzzles". */
export function restoreLegacyPuzzles(): void {
  for (const p of LEGACY_PUZZLES) {
    if (!hasProgress(p.id) || generatedPuzzles().some((q) => q.id === p.id)) continue
    addGenerated({ ...p, difficulty: grade(p)?.difficulty ?? 'expert' })
  }
}
