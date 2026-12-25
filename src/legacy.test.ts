import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

describe('restoreLegacyPuzzles', () => {
  beforeEach(() => {
    store.clear()
    vi.resetModules()
  })

  it('lists only first-release puzzles that have saved progress, once', async () => {
    store.set('fences:v1:puzzle:ten-10', '{}')
    const { restoreLegacyPuzzles } = await import('./legacy')
    const { generatedPuzzles } = await import('./library')
    restoreLegacyPuzzles()
    restoreLegacyPuzzles()
    expect(generatedPuzzles().map((p) => p.id)).toEqual(['ten-10'])
  })

  it('lists replaced built-in puzzles that have saved progress', async () => {
    store.set('fences:v1:puzzle:b-expert-50x50', '{}')
    const { restoreLegacyPuzzles } = await import('./legacy')
    const { generatedPuzzles } = await import('./library')
    const { PUZZLES } = await import('./engine/puzzles')
    restoreLegacyPuzzles()
    expect(generatedPuzzles().map((p) => [p.id, p.difficulty, p.width])).toEqual([['b-expert-50x50', 'expert', 50]])
    expect(PUZZLES.some((p) => p.id === 'b-expert-50x50')).toBe(false)
  })

  for (const id of ['b-hard-30x30-182ea0r', 'b-hard-30x30-1ifwzwt', 'b-easy-20x20-1t1vgzw', 'b-beginner-5x5-10qgkrx', 'b-beginner-7x7-h8eawh', 'b-beginner-10x10-gc9thq', 'b-beginner-15x15-vfang9'])
    it(`keeps an unfinished replaced built-in playable as it was, with its marks: ${id}`, async () => {
      const save = JSON.stringify({ marks: [1, 2, 0, 1], solved: false })
      store.set(`fences:v1:puzzle:${id}`, save)
      const { restoreLegacyPuzzles } = await import('./legacy')
      const { generatedPuzzles } = await import('./library')
      const { PUZZLES } = await import('./engine/puzzles')
      const { RETIRED_PUZZLES } = await import('./retiredPuzzles')
      restoreLegacyPuzzles()
      const old = RETIRED_PUZZLES.find((p) => p.id === id)!
      expect(generatedPuzzles().find((p) => p.id === id)?.clues).toEqual(old.clues)
      expect(store.get(`fences:v1:puzzle:${id}`)).toBe(save)
      expect(PUZZLES.some((p) => p.id === id)).toBe(false)
      expect(PUZZLES.some((p) => p.difficulty === old.difficulty && p.width === old.width)).toBe(true)
    })

  it('survives a reload', async () => {
    store.set('fences:v1:puzzle:big-25', '{}')
    ;(await import('./legacy')).restoreLegacyPuzzles()
    vi.resetModules()
    const { generatedPuzzles } = await import('./library')
    expect(generatedPuzzles().map((p) => p.id)).toEqual(['big-25'])
  })
})
