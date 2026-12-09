import { describe, expect, it } from 'vitest'
import { checkUnique } from './unique'
import { PUZZLES } from './puzzles'
import type { Puzzle } from './puzzle'

describe('checkUnique', () => {
  it('accepts real puzzles', () => {
    expect(checkUnique(PUZZLES[0])).toBe('unique')
    expect(checkUnique(PUZZLES[PUZZLES.length - 1])).toBe('unique')
  })

  it('rejects a board with no clues (many loops)', () => {
    const p: Puzzle = { id: 'e', width: 5, height: 5, clues: Array(25).fill(null), difficulty: 'easy' }
    expect(checkUnique(p)).toBe('many')
  })

  it('rejects a board with no loop', () => {
    const p: Puzzle = { id: 'n', width: 5, height: 5, clues: Array(25).fill(0), difficulty: 'easy' }
    expect(checkUnique(p)).toBe('none')
  })
})
