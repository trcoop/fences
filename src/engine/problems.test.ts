import { describe, expect, it } from 'vitest'
import { dotIndex, edgeCount, edgeIndex } from './board'
import { findProblems } from './problems'
import type { Mark, Puzzle } from './puzzle'

const p = (w: number, h: number, clues: (number | null)[]): Puzzle => ({ id: 't', width: w, height: h, clues })
const blank = (w: number, h: number) => new Array<Mark>(edgeCount(w, h)).fill(0)
const H = (w: number, h: number, x: number, y: number) => edgeIndex(w, h, 'h', x, y)
const V = (w: number, h: number, x: number, y: number) => edgeIndex(w, h, 'v', x, y)

describe('findProblems', () => {
  it('is quiet on an empty board', () => {
    expect(findProblems(p(2, 2, [1, 2, 3, 0]), blank(2, 2))).toEqual({ cells: [], dots: [], loop: [] })
  })

  it('flags a clue with too many lines', () => {
    const m = blank(2, 1)
    m[H(2, 1, 0, 0)] = 1
    m[V(2, 1, 0, 0)] = 1
    expect(findProblems(p(2, 1, [1, null]), m).cells).toEqual([0])
  })

  it('flags a clue that can no longer be reached', () => {
    const m = blank(2, 1)
    m[H(2, 1, 0, 0)] = 2
    m[V(2, 1, 0, 0)] = 2
    expect(findProblems(p(2, 1, [3, null]), m).cells).toEqual([0])
    expect(findProblems(p(2, 1, [2, null]), m).cells).toEqual([])
  })

  it('flags a dot with three lines and a dead end', () => {
    const w = 2, h = 2
    const m = blank(w, h)
    m[H(w, h, 0, 1)] = 1
    m[H(w, h, 1, 1)] = 1
    m[V(w, h, 1, 0)] = 1
    expect(findProblems(p(w, h, [null, null, null, null]), m).dots).toContain(dotIndex(w, 1, 1))
    const d = blank(w, h)
    d[H(w, h, 0, 0)] = 1 // corner dot (0,0): one line, other edge crossed
    d[V(w, h, 0, 0)] = 2
    expect(findProblems(p(w, h, [null, null, null, null]), d).dots).toEqual([dotIndex(w, 0, 0)])
  })

  it('flags a closed loop while other lines exist or clues are unmet', () => {
    const w = 3, h = 1
    const m = blank(w, h)
    const square = [H(w, h, 0, 0), H(w, h, 0, 1), V(w, h, 0, 0), V(w, h, 1, 0)]
    for (const e of square) m[e] = 1
    expect(findProblems(p(w, h, [4, null, null]), m).loop).toEqual([])
    expect(findProblems(p(w, h, [4, null, 1]), m).loop.sort()).toEqual([...square].sort())
    m[H(w, h, 2, 0)] = 1
    expect(findProblems(p(w, h, [4, null, null]), m).loop.sort()).toEqual([...square].sort())
  })
})
