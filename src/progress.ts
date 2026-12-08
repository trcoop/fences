import type { Mark, Puzzle } from './engine/puzzle'
import { isSolved } from './engine/rules'
import { hasPlayerMarks } from './engine/zeros'

export type Status = 'new' | 'progress' | 'solved'

export const countLines = (marks: Mark[]) => marks.filter((m) => m === 1).length

export function puzzleStatus(p: Puzzle, marks: Mark[], everSolved: boolean): Status {
  if (everSolved || isSolved(p, marks)) return 'solved'
  return hasPlayerMarks(p, marks) ? 'progress' : 'new'
}
