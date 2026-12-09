import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Puzzle } from './engine/puzzle'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

const puzzle = (id: string): Puzzle => ({ id, width: 5, height: 5, difficulty: 'easy', clues: new Array(25).fill(null) })

describe('shelf', () => {
  beforeEach(() => {
    store.clear()
    vi.resetModules()
  })

  it('puts puzzles to play first: in progress, then new, then solved, each keeping its order', async () => {
    const { playOrder } = await import('./shelf')
    const rows = [
      { id: 'a', status: 'solved' },
      { id: 'b', status: 'new' },
      { id: 'c', status: 'progress' },
      { id: 'd', status: 'new' },
      { id: 'e', status: 'progress' },
    ] as const
    expect(playOrder([...rows]).map((r) => r.id)).toEqual(['c', 'e', 'b', 'd', 'a'])
  })

  it('remembers which groups are open, with a default until changed', async () => {
    const { groupOpen, setGroupOpen } = await import('./shelf')
    expect(groupOpen('easy', true)).toBe(true)
    expect(groupOpen('hard', false)).toBe(false)
    setGroupOpen('easy', false)
    setGroupOpen('hard', true)
    vi.resetModules()
    const again = await import('./shelf')
    expect(again.groupOpen('easy', true)).toBe(false)
    expect(again.groupOpen('hard', false)).toBe(true)
  })

  it('ignores damaged group data', async () => {
    store.set('fences:v1:list-groups', '["easy"]')
    const { groupOpen } = await import('./shelf')
    expect(groupOpen('easy', true)).toBe(true)
  })
})

describe('deleting several made puzzles', () => {
  beforeEach(() => {
    store.clear()
    vi.resetModules()
  })

  it('removes only the named ones, with their progress, and keeps best times', async () => {
    const { addGenerated, deleteGenerated, generatedPuzzles } = await import('./library')
    for (const id of ['g1', 'g2', 'g3']) {
      addGenerated(puzzle(id))
      store.set(`fences:v1:puzzle:${id}`, '{}')
    }
    store.set('fences:v1:best', '[{"width":5,"height":5,"difficulty":"easy","clean":1000}]')
    deleteGenerated(['g1', 'g3'])
    expect(generatedPuzzles().map((p) => p.id)).toEqual(['g2'])
    expect(store.has('fences:v1:puzzle:g1')).toBe(false)
    expect(store.has('fences:v1:puzzle:g2')).toBe(true)
    expect(store.get('fences:v1:best')).toContain('1000')
    vi.resetModules()
    expect((await import('./library')).generatedPuzzles().map((p) => p.id)).toEqual(['g2'])
  })
})
