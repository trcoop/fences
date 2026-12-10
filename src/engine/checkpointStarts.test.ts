import { describe, expect, it } from 'vitest'
import { addAutos, apply, checkpoint, keepCheckpoint, lock, newGame, place, redo, restart, returnToCheckpoint, undo } from './history'
import { checkpointStarts, revertStarts } from './checkpointStarts'

describe('checkpointStarts', () => {
  it('is empty with no checkpoint open, or before the first move after one', () => {
    expect(checkpointStarts(apply(newGame(4), 0))).toEqual([])
    expect(checkpointStarts(checkpoint(apply(newGame(4), 0)))).toEqual([])
  })

  it('marks the first line after a checkpoint, not later moves', () => {
    let g = checkpoint(apply(newGame(5), 0))
    g = apply(apply(g, 2), 3)
    expect(checkpointStarts(g)).toEqual([{ edge: 2, level: 1 }])
  })

  it('marks a first cross too (and keeps it while that edge cycles on)', () => {
    let g = checkpoint(newGame(4))
    g = apply(apply(g, 1), 1) // empty -> line -> cross, the first tap is the start
    g = apply(g, 1)
    expect(checkpointStarts(g)).toEqual([{ edge: 1, level: 1 }])
  })

  it('marks every placement of a hint, but not auto-crosses added to the tap', () => {
    let g = checkpoint(newGame(6))
    g = place(g, [{ edge: 1, mark: 1 }, { edge: 2, mark: 2 }])
    expect(checkpointStarts(g)).toEqual([{ edge: 1, level: 1 }, { edge: 2, level: 1 }])

    let t = apply(checkpoint(newGame(6)), 3)
    t = addAutos(t, t.past[t.past.length - 1], [4, 5])
    expect(checkpointStarts(t)).toEqual([{ edge: 3, level: 1 }])
  })

  it('gives each nested level its own start', () => {
    let g = checkpoint(newGame(6))
    g = apply(g, 0)
    g = checkpoint(apply(g, 1))
    g = apply(apply(g, 2), 3)
    expect(checkpointStarts(g)).toEqual([{ edge: 0, level: 1 }, { edge: 2, level: 2 }])
    expect(revertStarts(g)).toEqual([2])
  })

  it('follows undo and redo of the first move', () => {
    const g = apply(checkpoint(newGame(4)), 2)
    const u = undo(g)
    expect(checkpointStarts(u)).toEqual([])
    expect(checkpointStarts(redo(u))).toEqual([{ edge: 2, level: 1 }])
    // After undoing it, a different first move takes over.
    expect(checkpointStarts(apply(u, 3))).toEqual([{ edge: 3, level: 1 }])
  })

  it('clears a level on revert and on keep, leaving the outer level', () => {
    let g = apply(checkpoint(newGame(6)), 0)
    g = apply(checkpoint(g), 1)
    expect(checkpointStarts(returnToCheckpoint(g))).toEqual([{ edge: 0, level: 1 }])
    expect(checkpointStarts(keepCheckpoint(g))).toEqual([{ edge: 0, level: 1 }])
    // Moves after keeping belong to level 1, which already has its start.
    expect(checkpointStarts(apply(keepCheckpoint(g), 4))).toEqual([{ edge: 0, level: 1 }])
    expect(checkpointStarts(restart(g))).toEqual([])
    // Undoing the revert brings the start back.
    expect(checkpointStarts(undo(returnToCheckpoint(g)))).toEqual(checkpointStarts(g))
  })

  it('a new checkpoint after a revert starts fresh', () => {
    let g = apply(checkpoint(newGame(4)), 0)
    g = apply(checkpoint(returnToCheckpoint(g)), 1)
    expect(checkpointStarts(g)).toEqual([{ edge: 1, level: 1 }])
  })

  it('ignores taps on locked edges', () => {
    let g = lock(apply(newGame(4), 0))
    g = apply(checkpoint(g), 0) // locked: no move
    expect(checkpointStarts(g)).toEqual([])
    g = apply(g, 1)
    expect(checkpointStarts(g)).toEqual([{ edge: 1, level: 1 }])
  })

  it('revertStarts is empty with no checkpoint, or no move since the latest', () => {
    expect(revertStarts(newGame(3))).toEqual([])
    expect(revertStarts(checkpoint(apply(checkpoint(newGame(3)), 0)))).toEqual([])
  })
})
