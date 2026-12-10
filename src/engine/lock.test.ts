import { describe, expect, it } from 'vitest'
import { apply, canUndo, checkpoint, goToLock, lock, lockState, newGame, place, redo, unlock, restart, returnToCheckpoint, undo, type GameState } from './history'

const taps = (s: GameState, ...edges: number[]) => edges.reduce(apply, s)
const unwind = (s: GameState) => {
  while (canUndo(s)) s = undo(s)
  return s
}

describe('lock', () => {
  const locked = lock(taps(newGame(6), 0, 1, 1))

  it('locks the marks there are, which can then not be tapped or placed', () => {
    expect(locked.locked).toEqual([1, 2, 0, 0, 0, 0])
    expect(apply(locked, 0)).toBe(locked)
    expect(place(locked, [{ edge: 1, mark: 1 }])).toBe(locked)
  })

  it('locks again past the lock without unlocking first, moving it forward', () => {
    const more = lock(taps(locked, 2))
    expect(more.locked).toEqual([1, 2, 1, 0, 0, 0])
    expect(apply(more, 2)).toBe(more)
    expect(goToLock(taps(more, 3)).marks).toEqual([1, 2, 1, 0, 0, 0])
  })

  it('tells whether there is a lock, the board is at it, or has moved past it', () => {
    expect(lockState(newGame(6))).toBe('none')
    expect(lockState(locked)).toBe('at')
    expect(lockState(taps(locked, 2))).toBe('past')
    expect(lockState(goToLock(taps(locked, 2)))).toBe('at')
    expect(lockState(lock(taps(locked, 2)))).toBe('at')
  })

  it('locking at the lock changes nothing', () => {
    expect(lock(locked)).toBe(locked)
  })

  it('unlocks all past the lock, keeping the marks and the history to undo', () => {
    const past = taps(locked, 2, 3)
    const free = unlock(past)
    expect(free.locked).toBeUndefined()
    expect(free.marks).toEqual(past.marks)
    expect(free.past).toEqual(past.past)
    expect(apply(free, 0).marks[0]).toBe(2)
    expect(unwind(free).marks).toEqual([0, 0, 0, 0, 0, 0])
  })

  it('keeps undo off locked marks until unlocked', () => {
    const s = undo(taps(locked, 2))
    expect(s.marks).toEqual([1, 2, 0, 0, 0, 0])
    expect(undo(s)).toBe(s)
    expect(s.locked).toEqual(locked.locked)
    expect(redo(s).marks).toEqual([1, 2, 1, 0, 0, 0])
    expect(unwind(unlock(s)).marks).toEqual([0, 0, 0, 0, 0, 0])
  })

  it('survives returning to a checkpoint made before it', () => {
    const s = returnToCheckpoint(lock(taps(checkpoint(taps(newGame(6), 0)), 3)))
    expect(s.marks).toEqual([1, 0, 0, 1, 0, 0])
  })

  it('goes back to the lock as one undoable step', () => {
    const wrong = taps(locked, 2, 3)
    const back = goToLock(wrong)
    expect(back.marks).toEqual([1, 2, 0, 0, 0, 0])
    expect(undo(back).marks).toEqual(wrong.marks)
    expect(goToLock(back)).toBe(back)
  })

  it('is cleared by Restart; undoing the Restart brings it back', () => {
    const s = restart(locked)
    expect(s.locked).toBeUndefined()
    expect(apply(s, 0).marks[0]).toBe(1)
    expect(undo(s).locked).toEqual(locked.locked)
    expect(redo(undo(s)).locked).toBeUndefined()
  })

  it('a later lock is not changed by undoing an earlier Restart', () => {
    const s = unwind(lock(taps(restart(locked), 4)))
    expect(s.locked![4]).toBe(1)
    expect(s.marks[4]).toBe(1)
  })
})
