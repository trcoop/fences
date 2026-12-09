import type { Puzzle } from './engine/puzzle'
import { codeFromText, decodePuzzle, sameBoard } from './engine/share'
import { checkUnique } from './engine/unique'
import { addGenerated } from './library'

export type OpenResult = { id: string } | { error: string }

/**
 * Opens a shared code or link: a puzzle the player already has (same board)
 * opens as it is; otherwise it joins their puzzles with fresh progress.
 */
export function openShared(text: string, known: Puzzle[]): OpenResult {
  const p = decodePuzzle(codeFromText(text))
  if (!p) return { error: "That code isn't right. Check it was copied in full." }
  const have = known.find((q) => sameBoard(q, p))
  if (have) return { id: have.id }
  const unique = checkUnique(p)
  if (unique === 'none') return { error: 'That puzzle has no solution.' }
  if (unique === 'many') return { error: 'That puzzle has more than one solution.' }
  addGenerated(p)
  return { id: p.id }
}
