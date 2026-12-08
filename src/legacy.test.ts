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

  it('survives a reload', async () => {
    store.set('fences:v1:puzzle:big-25', '{}')
    ;(await import('./legacy')).restoreLegacyPuzzles()
    vi.resetModules()
    const { generatedPuzzles } = await import('./library')
    expect(generatedPuzzles().map((p) => p.id)).toEqual(['big-25'])
  })
})
