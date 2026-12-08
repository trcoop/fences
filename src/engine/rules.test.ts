import { describe, expect, it } from 'vitest'
import { cellEdges, edgeCount, edgeIndex } from './board'
import type { Mark, Puzzle } from './puzzle'
import { cycleMark, isSolved } from './rules'

function marksFor(w: number, h: number, edges: number[]): Mark[] {
  const m: Mark[] = new Array(edgeCount(w, h)).fill(0)
  for (const e of edges) m[e] = 1
  return m
}

describe('cycleMark', () => {
  it('cycles empty -> line -> x -> empty', () => {
    expect(cycleMark(0)).toBe(1)
    expect(cycleMark(1)).toBe(2)
    expect(cycleMark(2)).toBe(0)
  })
})

describe('isSolved', () => {
  // 2x1 board, loop around both cells.
  const p: Puzzle = { id: 't', width: 2, height: 1, clues: [3, 3] }
  const loop = [
    edgeIndex(2, 1, 'h', 0, 0), edgeIndex(2, 1, 'h', 1, 0),
    edgeIndex(2, 1, 'h', 0, 1), edgeIndex(2, 1, 'h', 1, 1),
    edgeIndex(2, 1, 'v', 0, 0), edgeIndex(2, 1, 'v', 2, 0),
  ]

  it('accepts a single loop meeting all clues', () => {
    expect(isSolved(p, marksFor(2, 1, loop))).toBe(true)
  })

  it('treats x marks as empty', () => {
    const m = marksFor(2, 1, loop)
    m[edgeIndex(2, 1, 'v', 1, 0)] = 2
    expect(isSolved(p, m)).toBe(true)
  })

  it('rejects an empty board', () => {
    expect(isSolved({ id: 'e', width: 2, height: 1, clues: [null, null] }, marksFor(2, 1, []))).toBe(false)
  })

  it('rejects unmet clues', () => {
    expect(isSolved({ ...p, clues: [2, 3] }, marksFor(2, 1, loop))).toBe(false)
  })

  it('rejects two separate loops even when every clue is met', () => {
    // 3x1 board: loops around cell 0 and cell 2, middle cell clue 2.
    const w = 3, h = 1
    const q: Puzzle = { id: 'two', width: w, height: h, clues: [4, 2, 4] }
    const m = marksFor(w, h, [...cellEdges(w, h, 0, 0), ...cellEdges(w, h, 2, 0)])
    expect(isSolved(q, m)).toBe(false)
    expect(isSolved({ ...q, clues: [null, null, null] }, m)).toBe(false)
  })

  it('rejects a loop plus a stray segment', () => {
    const w = 3, h = 1
    const q: Puzzle = { id: 's', width: w, height: h, clues: [4, null, null] }
    const m = marksFor(w, h, [...cellEdges(w, h, 0, 0), edgeIndex(w, h, 'h', 2, 0)])
    expect(isSolved(q, m)).toBe(false)
  })

  it('rejects an open path', () => {
    const q: Puzzle = { id: 'o', width: 2, height: 1, clues: [null, null] }
    expect(isSolved(q, marksFor(2, 1, loop.slice(0, 5)))).toBe(false)
  })
})
