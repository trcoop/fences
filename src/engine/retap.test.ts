import { describe, expect, it } from 'vitest'
import { autoCrosses, releaseAutos } from './aids'
import { cellEdges, edgeCount, edgeIndex } from './board'
import { addAutos, apply, checkpoint, newGame, redo, returnToCheckpoint, undo, type GameState } from './history'
import type { Puzzle } from './puzzle'

// 3x3 with a 1 in the middle and a 1 to its right.
const p: Puzzle = { id: 't', width: 3, height: 3, clues: [null, null, null, null, 1, 1, null, null, null] }
const top = edgeIndex(3, 3, 'h', 1, 1)
const [, bottom, left, shared] = cellEdges(3, 3, 1, 1)
const far = edgeIndex(3, 3, 'h', 0, 0)

const tap = (s: GameState, e: number) => releaseAutos(p, apply(s, e))
/** A tap followed by its delayed auto-crosses. */
const auto = (s: GameState, e: number) => {
  const t = tap(s, e)
  return addAutos(t, t.past[t.past.length - 1], autoCrosses(p, t.marks, e))
}
const start = () => newGame(edgeCount(3, 3))
const at = (s: GameState, es = [bottom, left, shared]) => es.map((e) => s.marks[e])

describe('removing a line takes its auto crosses with it', () => {
  it('on the next tap, or after other moves', () => {
    const line = auto(start(), top)
    expect(at(line)).toEqual([2, 2, 2])
    expect(at(tap(line, top))).toEqual([0, 0, 0])
    const later = tap(tap(line, far), top)
    expect(at(later)).toEqual([0, 0, 0])
    expect(later.marks[far]).toBe(1)
  })

  it('keeps a cross another satisfied number still justifies, until that goes too', () => {
    const other = edgeIndex(3, 3, 'h', 2, 1) // finishes the right-hand 1
    const both = auto(auto(start(), top), other)
    const one = tap(both, top)
    expect(at(one)).toEqual([0, 0, 2])
    expect(tap(one, other).marks[shared]).toBe(0)
  })

  it('keeps crosses the player has touched', () => {
    const line = auto(start(), top)
    const mine = tap(tap(tap(line, left), left), left) // cross -> empty -> line -> cross
    expect(mine.marks[left]).toBe(2)
    expect(at(tap(mine, top))).toEqual([0, 2, 0])
  })

  it('undoes and redoes as part of the tap that removed the line', () => {
    const line = auto(start(), top)
    const gone = tap(tap(line, far), top)
    const back = undo(gone)
    expect(at(back)).toEqual([2, 2, 2])
    expect(at(redo(back))).toEqual([0, 0, 0])
    expect(at(tap(back, top))).toEqual([0, 0, 0])
  })

  it('still knows its auto crosses after returning to a checkpoint', () => {
    const saved = checkpoint(auto(start(), top))
    const back = returnToCheckpoint(tap(saved, top))
    expect(at(back)).toEqual([2, 2, 2])
    expect(at(tap(back, top))).toEqual([0, 0, 0])
  })

  it('does not treat a cross the player had at the checkpoint as automatic', () => {
    const mine = checkpoint(tap(tap(tap(start(), top), left), left))
    expect(mine.marks[left]).toBe(2)
    // Clear it, then let auto-cross put it back, then return.
    const redone = auto(tap(tap(mine, left), top), top)
    const again = auto(tap(tap(redone, top), top), top)
    const back = returnToCheckpoint(again)
    expect(tap(back, top).marks[left]).toBe(2)
    expect(back.marks[bottom]).toBe(0)
  })
})
