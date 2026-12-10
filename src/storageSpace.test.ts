import { beforeEach, describe, expect, it } from 'vitest'
import { edgeCount } from './engine/board'
import { apply, checkpoint, lock, newGame } from './engine/history'
import type { Puzzle } from './engine/puzzle'
import { backupKey, loadGame, saveGame, storageKey } from './storage'
import { saveOrTidy, storageUse, tidyStorage } from './storageSpace'

/** localStorage with a size limit in characters, and key enumeration. */
class LimitedStorage {
  data = new Map<string, string>()
  constructor(public limit = Infinity) {}
  get length() { return this.data.size }
  key(i: number) { return [...this.data.keys()][i] ?? null }
  getItem(k: string) { return this.data.has(k) ? this.data.get(k)! : null }
  setItem(k: string, v: string) {
    const used = [...this.data].reduce((n, [key, val]) => n + (key === k ? 0 : key.length + val.length), 0)
    if (used + k.length + v.length > this.limit) throw new Error('QuotaExceededError')
    this.data.set(k, String(v))
  }
  removeItem(k: string) { this.data.delete(k) }
}

const puzzle = (id: string): Puzzle => ({ id, width: 3, height: 3, clues: new Array(9).fill(null) })
const n = edgeCount(3, 3)
let many = newGame(n)
for (let i = 0; i < 400; i++) many = apply(many, i % n)
let store: LimitedStorage

beforeEach(() => {
  store = new LimitedStorage()
  ;(globalThis as { localStorage?: unknown }).localStorage = store
})

describe('storage use', () => {
  it('counts every key and value, two bytes a character', () => {
    store.setItem('ab', 'cde')
    store.setItem('f', '')
    expect(storageUse()).toEqual({ bytes: 12, keys: 2 })
  })

  it('is zero when storage is blocked', () => {
    ;(globalThis as { localStorage?: unknown }).localStorage = undefined
    expect(storageUse()).toEqual({ bytes: 0, keys: 0 })
  })
})

describe('tidying storage', () => {
  it('drops the history of solved puzzles but keeps their board and solved mark', () => {
    saveGame(puzzle('a'), many, true)
    expect(tidyStorage()).toBeGreaterThan(0)
    expect(loadGame(puzzle('a'))).toEqual({ game: { ...newGame(n), marks: many.marks }, solved: true })
  })

  it('removes saves of puzzles never started', () => {
    saveGame(puzzle('a'), apply(apply(apply(newGame(n), 1), 1), 1), false)
    tidyStorage()
    expect(store.getItem(storageKey('a'))).toBeNull()
  })

  it('never touches started progress, checkpoints, locks or backups', () => {
    saveGame(puzzle('a'), many, false)
    saveGame(puzzle('b'), checkpoint(newGame(n)), false)
    saveGame(puzzle('c'), lock(newGame(n)), false)
    store.setItem(backupKey('d'), '{oops')
    const before = new Map(store.data)
    expect(tidyStorage()).toBe(0)
    expect(store.data).toEqual(before)
  })

  it('leaves alone the puzzle being saved', () => {
    saveGame(puzzle('a'), many, true)
    expect(tidyStorage('a')).toBe(0)
  })
})

describe('saving when storage is full', () => {
  it('tidies and then saves the whole game', () => {
    saveGame(puzzle('old'), many, true)
    store.limit = [...store.data].reduce((t, [k, v]) => t + k.length + v.length, 0) + 300
    const game = apply(newGame(n), 2)
    expect(saveGame(puzzle('new'), checkpoint(many), false)).toBe(true) // board only, with less history
    expect(saveOrTidy(puzzle('new'), checkpoint(many), false)).toBe(true)
    expect(loadGame(puzzle('new')).game.past.length).toBe(401)
    expect(loadGame(puzzle('old')).solved).toBe(true)
    expect(saveOrTidy(puzzle('new'), game, false)).toBe(true)
  })

  it('says so when nothing can be written', () => {
    store.limit = 0
    expect(saveOrTidy(puzzle('a'), many, false)).toBe(false)
  })
})
