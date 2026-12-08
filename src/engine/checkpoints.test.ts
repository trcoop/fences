import { describe, expect, it } from 'vitest'
import { apply, checkpoint, keepCheckpoint, markLevels, newGame, redo, restart, returnToCheckpoint, undo } from './history'

describe('checkpoints', () => {
  it('stacks, and marks made after each get its level', () => {
    let g = apply(newGame(5), 0)
    g = checkpoint(g)
    g = apply(g, 1)
    g = checkpoint(g)
    g = apply(apply(g, 2), 0) // edge 0: line -> x after checkpoint 2
    expect(g.checkpoints).toHaveLength(2)
    expect(markLevels(g)).toEqual([2, 1, 2, 0, 0])
  })

  it('an edge changed back to its checkpoint mark drops to the older level', () => {
    let g = checkpoint(apply(newGame(2), 0))
    g = apply(apply(apply(g, 0), 0), 0) // cycles back to line
    expect(markLevels(g)).toEqual([0, 0])
  })

  it('returns to the latest checkpoint in one undoable step', () => {
    let g = checkpoint(apply(newGame(4), 0))
    g = apply(apply(g, 1), 2)
    const r = returnToCheckpoint(g)
    expect(r.marks).toEqual([1, 0, 0, 0])
    expect(r.checkpoints).toHaveLength(0)
    const u = undo(r)
    expect(u.marks).toEqual(g.marks)
    expect(u.checkpoints).toEqual(g.checkpoints)
    expect(markLevels(u)).toEqual([0, 1, 1, 0])
    expect(redo(u)).toEqual({ ...r, past: r.past, future: [] })
  })

  it('returns one level at a time', () => {
    let g = checkpoint(apply(newGame(3), 0))
    g = checkpoint(apply(g, 1))
    g = apply(g, 2)
    g = returnToCheckpoint(g)
    expect(g.marks).toEqual([1, 1, 0])
    expect(markLevels(g)).toEqual([0, 1, 0])
    g = returnToCheckpoint(g)
    expect(g.marks).toEqual([1, 0, 0])
  })

  it('keeps an attempt: marks stay, level merges down, undo brings it back', () => {
    let g = checkpoint(checkpoint(newGame(3)))
    g = apply(g, 1)
    const k = keepCheckpoint(g)
    expect(k.marks).toEqual([0, 1, 0])
    expect(k.checkpoints).toHaveLength(1)
    expect(markLevels(k)).toEqual([0, 1, 0])
    expect(undo(k).checkpoints).toEqual(g.checkpoints)
  })

  it('undoing a checkpoint removes it; redo restores it', () => {
    const g = checkpoint(apply(newGame(2), 1))
    expect(undo(g).checkpoints).toEqual([])
    expect(redo(undo(g)).checkpoints).toEqual([[0, 1]])
  })

  it('does nothing without a checkpoint', () => {
    const g = apply(newGame(2), 0)
    expect(returnToCheckpoint(g)).toBe(g)
    expect(keepCheckpoint(g)).toBe(g)
  })

  it('restart clears checkpoints too, undoably', () => {
    const g = apply(checkpoint(apply(newGame(3), 0)), 1)
    const r = restart(g)
    expect(r.marks).toEqual([0, 0, 0])
    expect(r.checkpoints).toEqual([])
    expect(undo(r)).toMatchObject({ marks: g.marks, checkpoints: g.checkpoints })
    expect(restart(checkpoint(newGame(2))).checkpoints).toEqual([])
  })
})

describe('apply with extra crosses', () => {
  it('crosses empty edges in the same step and undoes them together', () => {
    const g = apply(apply(newGame(4), 3), 3) // edge 3 is x
    const a = apply(g, 0, () => [1, 3, 0, 1])
    expect(a.marks).toEqual([1, 2, 0, 2])
    expect(a.past.at(-1)!.edges).toEqual([0, 1])
    expect(undo(a).marks).toEqual(g.marks)
  })
})
