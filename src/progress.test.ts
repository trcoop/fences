import { describe, expect, it } from 'vitest'
import { edgeCount } from './engine/board'
import type { Mark, Puzzle } from './engine/puzzle'
import { countLines, puzzleStatus } from './progress'

const p: Puzzle = { id: 'p', width: 1, height: 1, clues: [4] }
const marks = (...m: Mark[]) => m
const empty = new Array<Mark>(edgeCount(1, 1)).fill(0)

describe('progress', () => {
  it('counts only lines', () => {
    expect(countLines(marks(1, 2, 0, 1))).toBe(2)
  })

  it('classifies a board', () => {
    expect(puzzleStatus(p, empty, false)).toBe('new')
    expect(puzzleStatus(p, marks(2, 0, 0, 0), false)).toBe('progress')
    expect(puzzleStatus(p, marks(1, 1, 1, 1), false)).toBe('solved')
  })

  it('stays solved once solved', () => {
    expect(puzzleStatus(p, empty, true)).toBe('solved')
  })
})
