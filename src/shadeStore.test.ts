import { beforeEach, describe, expect, it } from 'vitest'
import type { Puzzle } from './engine/puzzle'
import { loadShades, saveShades } from './shadeStore'
import { removeGame, shadeKey } from './storage'

const p: Puzzle = { id: 'p1', width: 2, height: 2, clues: [null, 1, null, 2] }
let data: Map<string, string>

beforeEach(() => {
  data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('shade store', () => {
  it('starts clear', () => {
    expect(loadShades(p)).toEqual([0, 0, 0, 0])
  })

  it('round-trips per puzzle', () => {
    saveShades(p.id, [1, 0, 2, 0])
    expect(loadShades(p)).toEqual([1, 0, 2, 0])
    expect(loadShades({ ...p, id: 'p2' })).toEqual([0, 0, 0, 0])
  })

  it('removes the entry when nothing is shaded', () => {
    saveShades(p.id, [1, 0, 0, 0])
    saveShades(p.id, [0, 0, 0, 0])
    expect(data.has(shadeKey(p.id))).toBe(false)
  })

  it('ignores damaged or wrong-sized data', () => {
    data.set(shadeKey(p.id), '01x0')
    expect(loadShades(p)).toEqual([0, 0, 0, 0])
    data.set(shadeKey(p.id), '012')
    expect(loadShades(p)).toEqual([0, 0, 0, 0])
  })

  it('is forgotten with the puzzle', () => {
    saveShades(p.id, [1, 0, 2, 0])
    removeGame(p.id)
    expect(loadShades(p)).toEqual([0, 0, 0, 0])
  })
})
