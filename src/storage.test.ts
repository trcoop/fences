import { beforeEach, describe, expect, it } from 'vitest'
import { edgeCount } from './engine/board'
import { addAutos, apply, checkpoint, keepCheckpoint, lockIn, newGame, restart, returnToCheckpoint, undo } from './engine/history'
import type { Puzzle } from './engine/puzzle'
import { loadGame, loadLastPuzzle, saveGame, saveLastPuzzle, storageKey } from './storage'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.has(k) ? this.data.get(k)! : null }
  setItem(k: string, v: string) { this.data.set(k, String(v)) }
  removeItem(k: string) { this.data.delete(k) }
}

const p: Puzzle = { id: 'p1', width: 2, height: 2, clues: [null, 1, null, 2] }
const n = edgeCount(2, 2)
let store: MemoryStorage

beforeEach(() => {
  store = new MemoryStorage()
  ;(globalThis as { localStorage?: unknown }).localStorage = store
})

describe('storage', () => {
  it('keeps a lock, and the one a Restart cleared', () => {
    const locked = lockIn(apply(newGame(n), 2))
    saveGame(p, locked, false)
    expect(loadGame(p).game.locked).toEqual(locked.locked)
    saveGame(p, restart(locked), false)
    expect(undo(loadGame(p).game).locked).toEqual(locked.locked)
  })

  it('starts fresh when nothing is saved', () => {
    expect(loadGame(p)).toEqual({ game: newGame(n), solved: false })
  })

  it('round-trips marks, history and solved flag', () => {
    const g = undo(apply(apply(newGame(n), 3), 5))
    saveGame(p, g, true)
    expect(loadGame(p)).toEqual({ game: g, solved: true })
  })

  it('keeps puzzles separate', () => {
    saveGame(p, apply(newGame(n), 0), false)
    expect(loadGame({ ...p, id: 'p2' }).game.marks.every((m) => m === 0)).toBe(true)
  })

  it('loads saves made before checkpoints existed', () => {
    const marks = new Array(n).fill(0)
    marks[3] = 1
    const past = [{ edges: [3], from: [0], to: [1] }]
    store.setItem(storageKey(p.id), JSON.stringify({ v: 1, marks, past, future: [], solved: false }))
    expect(loadGame(p)).toEqual({ game: { marks, past, future: [], checkpoints: [] }, solved: false })
  })

  it('round-trips checkpoints and checkpoint moves', () => {
    let g = checkpoint(apply(newGame(n), 1))
    g = checkpoint(apply(g, 2))
    g = apply(g, 4)
    g = keepCheckpoint(g)
    g = returnToCheckpoint(checkpoint(apply(g, 5)))
    g = undo(g)
    saveGame(p, g, false)
    expect(loadGame(p)).toEqual({ game: g, solved: false })
    expect(store.getItem(storageKey(p.id))).toContain('"checkpoints":["')
  })

  it('keeps the marks when checkpoints are damaged', () => {
    const marks = new Array(n).fill(0)
    marks[0] = 2
    store.setItem(storageKey(p.id), JSON.stringify({ v: 1, marks, past: [], future: [], checkpoints: ['9'] }))
    expect(loadGame(p).game).toEqual({ ...newGame(n), marks })
  })

  it('saves the board with less history when storage is nearly full', () => {
    const g = apply(apply(newGame(n), 0), 1)
    let calls = 0
    const real = store.setItem.bind(store)
    store.setItem = (k: string, v: string) => {
      if (++calls < 3) throw new Error('full')
      real(k, v)
    }
    saveGame(p, g, false)
    expect(loadGame(p).game.marks).toEqual(g.marks)
  })

  const bad: [string, unknown][] = [
    ['bad checkpoint move', JSON.stringify({ v: 1, marks: new Array(n).fill(0), past: [{ edges: [], from: [], to: [], cp: 'pop', snaps: [] }], future: [] })],
    ['empty move', JSON.stringify({ v: 1, marks: new Array(n).fill(0), past: [{ edges: [], from: [], to: [] }], future: [] })],
    ['not json', '{oops'],
    ['null', 'null'],
    ['old version', JSON.stringify({ v: 0, marks: new Array(n).fill(0), past: [], future: [] })],
    ['wrong length', JSON.stringify({ v: 1, marks: [0, 1], past: [], future: [] })],
    ['bad mark', JSON.stringify({ v: 1, marks: new Array(n).fill(7), past: [], future: [] })],
    ['bad move', JSON.stringify({ v: 1, marks: new Array(n).fill(0), past: [{ edges: [99], from: [0], to: [1] }], future: [] })],
    ['missing history', JSON.stringify({ v: 1, marks: new Array(n).fill(0) })],
    ['array', '[]'],
  ]
  for (const [name, raw] of bad) {
    it(`starts fresh on bad data: ${name}`, () => {
      store.setItem(storageKey(p.id), raw as string)
      expect(loadGame(p)).toEqual({ game: newGame(n), solved: false })
    })
  }

  it('survives storage that throws', () => {
    ;(globalThis as { localStorage?: unknown }).localStorage = {
      getItem() { throw new Error('denied') },
      setItem() { throw new Error('full') },
    }
    expect(() => saveGame(p, newGame(n), false)).not.toThrow()
    expect(loadGame(p)).toEqual({ game: newGame(n), solved: false })
    expect(loadLastPuzzle()).toBeNull()
  })

  it('remembers the last puzzle', () => {
    expect(loadLastPuzzle()).toBeNull()
    saveLastPuzzle('p1')
    expect(loadLastPuzzle()).toBe('p1')
  })
})

describe('automatic crosses', () => {
  it('are still known as automatic after a reload', () => {
    const t = apply(newGame(n), 0)
    const game = addAutos(t, t.past[0], [1])
    saveGame(p, game, false)
    expect(loadGame(p).game.past[0].autos).toEqual([1])
  })
})
