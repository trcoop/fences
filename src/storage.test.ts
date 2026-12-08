import { beforeEach, describe, expect, it } from 'vitest'
import { edgeCount } from './engine/board'
import { apply, newGame, undo } from './engine/history'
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

  const bad: [string, unknown][] = [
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
