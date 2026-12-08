import { DIFFICULTY_LABEL } from '../engine/difficulty'
import type { Puzzle } from '../engine/puzzle'

/** A puzzle is named by its level; its size is shown beside the name. */
export const puzzleName = (p: Puzzle) => (p.difficulty ? DIFFICULTY_LABEL[p.difficulty] : 'Puzzle')
export const puzzleSize = (p: Puzzle) => `${p.width} × ${p.height}`
