import { describe, expect, it } from 'vitest'
import { autoCrosses, clueFinished, releaseAutos } from './aids'
import { cellEdges, edgeCount, edgeIndex } from './board'
import { addAutos, apply, checkpoint, newGame, restart, undo } from './history'
import type { Mark, Puzzle } from './puzzle'
import { puzzleStatus } from '../progress'
import { crossZeros, hasPlayerMarks } from './zeros'

// 3x1: a 0 on the left, a 1 in the middle.
const p: Puzzle = { id: 'z', width: 3, height: 1, clues: [0, 1, null] }
const zero = cellEdges(3, 1, 0, 0)

describe('clueFinished', () => {
  it('does not count a 0 as finished just because it has no lines', () => {
    const m = new Array<Mark>(edgeCount(3, 1)).fill(0)
    expect(clueFinished(p, m, 0)).toBe(false)
    zero.slice(0, 3).forEach((e) => (m[e] = 2))
    expect(clueFinished(p, m, 0)).toBe(false)
    m[zero[3]] = 2
    expect(clueFinished(p, m, 0)).toBe(true)
  })
  it('counts other clues by their lines', () => {
    const m = new Array<Mark>(edgeCount(3, 1)).fill(0)
    expect(clueFinished(p, m, 1)).toBe(false)
    m[edgeIndex(3, 1, 'h', 1, 0)] = 1
    expect(clueFinished(p, m, 1)).toBe(true)
  })
})

describe('crossZeros', () => {
  it('crosses empty edges around 0s without an undo step, keeping lines', () => {
    const s0 = newGame(edgeCount(3, 1))
    s0.marks[zero[0]] = 1
    const s = crossZeros(p, s0)
    expect(s.past).toHaveLength(0)
    expect(s.marks[zero[0]]).toBe(1)
    for (const e of zero.slice(1)) expect(s.marks[e]).toBe(2)
    expect(crossZeros(p, s)).toBe(s)
  })
  it('also fills open checkpoints, so the crosses are not drawn as checkpoint marks', () => {
    const s = crossZeros(p, checkpoint(newGame(edgeCount(3, 1))))
    for (const e of zero) expect(s.checkpoints[0][e]).toBe(2)
  })
  it('does not count as progress, and is put back after restart', () => {
    const s = crossZeros(p, newGame(edgeCount(3, 1)))
    expect(hasPlayerMarks(p, s.marks)).toBe(false)
    expect(puzzleStatus(p, s.marks, false)).toBe('new')
    const played = apply(s, edgeIndex(3, 1, 'h', 2, 0))
    expect(hasPlayerMarks(p, played.marks)).toBe(true)
    const again = crossZeros(p, restart(played))
    expect(hasPlayerMarks(p, again.marks)).toBe(false)
    for (const e of zero) expect(again.marks[e]).toBe(2)
  })
})

describe('addAutos (delayed auto-cross)', () => {
  const q: Puzzle = { id: 'a', width: 3, height: 3, clues: [null, null, null, null, 1, null, null, null, null] }
  const top = edgeIndex(3, 3, 'h', 1, 1)
  const tap = () => apply(newGame(edgeCount(3, 3)), top)

  it('amends the tap so one undo removes the line and its crosses', () => {
    const s1 = tap()
    const move = s1.past[0]
    const s2 = addAutos(s1, move, autoCrosses(q, s1.marks, top))
    expect(s2.past).toHaveLength(1)
    expect(s2.marks.filter((m) => m === 2)).toHaveLength(3)
    expect(undo(s2).marks.every((m) => m === 0)).toBe(true)
  })
  it('a re-tap after they appeared still takes them back', () => {
    const s1 = tap()
    const s2 = addAutos(s1, s1.past[0], autoCrosses(q, s1.marks, top))
    const s3 = releaseAutos(q, apply(s2, top))
    expect(s3.marks[top]).toBe(2)
    expect(s3.marks.filter((m) => m === 2)).toHaveLength(1)
  })
  it('does nothing once the tap is no longer the latest move', () => {
    const s1 = tap()
    const crosses = autoCrosses(q, s1.marks, top)
    expect(addAutos(undo(s1), s1.past[0], crosses).marks.every((m) => m === 0)).toBe(true)
    const s2 = apply(s1, edgeIndex(3, 3, 'h', 0, 0))
    expect(addAutos(s2, s1.past[0], crosses)).toBe(s2)
  })
})
