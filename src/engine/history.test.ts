import { describe, expect, it } from 'vitest'
import { apply, canRedo, canUndo, newGame, redo, restart, undo } from './history'

describe('history', () => {
  it('cycles a mark and records it', () => {
    const g0 = newGame(4)
    const g1 = apply(g0, 2)
    expect(g1.marks).toEqual([0, 0, 1, 0])
    expect(g0.marks).toEqual([0, 0, 0, 0])
    expect(canUndo(g1)).toBe(true)
    expect(apply(apply(g1, 2), 2).marks[2]).toBe(0)
  })

  it('undoes and redoes', () => {
    const g = apply(apply(newGame(4), 0), 1)
    const u = undo(g)
    expect(u.marks).toEqual([1, 0, 0, 0])
    expect(canRedo(u)).toBe(true)
    expect(redo(u).marks).toEqual([1, 1, 0, 0])
    expect(undo(undo(u)).marks).toEqual([0, 0, 0, 0])
    expect(undo(newGame(2))).toEqual(newGame(2))
    expect(redo(g)).toBe(g)
  })

  it('clears redo history on a new move after undo', () => {
    const u = undo(apply(apply(newGame(4), 0), 1))
    const n = apply(u, 3)
    expect(canRedo(n)).toBe(false)
    expect(n.marks).toEqual([1, 0, 0, 1])
  })

  it('restarts as one undoable step', () => {
    const g = apply(apply(apply(newGame(4), 0), 1), 1)
    const r = restart(g)
    expect(r.marks).toEqual([0, 0, 0, 0])
    expect(undo(r).marks).toEqual([1, 2, 0, 0])
    expect(restart(newGame(3)).past).toHaveLength(0)
  })
})
