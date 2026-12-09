import { beforeEach, describe, expect, it } from 'vitest'
import { encodePuzzle } from './engine/share'
import { PUZZLES } from './engine/puzzles'
import { generate } from './engine/generate'
import type { Puzzle } from './engine/puzzle'

let data: Map<string, string>
beforeEach(() => {
  data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('openShared', () => {
  it('opens a puzzle the player already has', async () => {
    const { openShared } = await import('./sharedPuzzle')
    expect(openShared(encodePuzzle(PUZZLES[2]), PUZZLES)).toEqual({ id: PUZZLES[2].id })
  })

  it('adds a new puzzle once, from a code or a link', async () => {
    const { openShared } = await import('./sharedPuzzle')
    const { generatedPuzzles } = await import('./library')
    const p = generate({ width: 6, height: 5, difficulty: 'easy', seed: 11 })
    const r = openShared(`https://trcoop.github.io/fences/#/s/${encodePuzzle(p)}`, [])
    expect('id' in r && r.id.startsWith('s-')).toBe(true)
    const again = openShared(encodePuzzle(p), generatedPuzzles())
    expect(again).toEqual(r)
    expect(generatedPuzzles().filter((q) => 'id' in r && q.id === r.id)).toHaveLength(1)
  })

  it('explains bad codes and puzzles without one answer', async () => {
    const { openShared } = await import('./sharedPuzzle')
    expect(openShared('garbage', [])).toHaveProperty('error')
    const empty: Puzzle = { id: 'e', width: 5, height: 5, clues: Array(25).fill(null), difficulty: 'easy' }
    expect(openShared(encodePuzzle(empty), [])).toEqual({ error: 'That puzzle has more than one solution.' })
  })
})
