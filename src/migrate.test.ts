import { beforeEach, describe, expect, it } from 'vitest'
import { migrateLevels } from './migrate'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.has(k) ? this.data.get(k)! : null }
  setItem(k: string, v: string) { this.data.set(k, String(v)) }
  removeItem(k: string) { this.data.delete(k) }
}
let store: MemoryStorage
beforeEach(() => {
  ;(globalThis as { localStorage?: unknown }).localStorage = store = new MemoryStorage()
})

const set = (k: string, v: unknown) => store.setItem(`fences:v1:${k}`, typeof v === 'string' ? v : JSON.stringify(v))
const get = (k: string) => store.getItem(`fences:v1:${k}`)
const json = (k: string) => JSON.parse(get(k)!)

describe('four levels to five', () => {
  const list = [
    { id: 'g-10x10-medium-1', difficulty: 'medium' },
    { id: 'g-10x10-hard-2', difficulty: 'hard' },
    { id: 'g-10x10-expert-3', difficulty: 'expert' },
    { id: 'g-10x10-beginner-4', difficulty: 'beginner' },
  ]

  it('renames difficulties but never ids, once', () => {
    set('generated', list)
    set('best', [{ width: 5, height: 5, difficulty: 'medium', clean: 1 }, { width: 5, height: 5, difficulty: 'hard', aided: 2 }])
    set('new-options', { w: '10', h: '10', difficulty: 'hard' })
    set('puzzle:g-10x10-hard-2', 'marks')
    migrateLevels()
    migrateLevels()
    expect(json('generated').map((p: { difficulty: string }) => p.difficulty)).toEqual(['easy', 'medium', 'expert', 'beginner'])
    expect(json('generated').map((p: { id: string }) => p.id)).toEqual(list.map((p) => p.id))
    expect(json('best').map((b: { difficulty: string }) => b.difficulty)).toEqual(['easy', 'medium'])
    expect(json('new-options').difficulty).toBe('medium')
    expect(get('puzzle:g-10x10-hard-2')).toBe('marks')
  })

  it('moves the Expert lesson to level 4 and keeps it and Hard unlocked', () => {
    for (const k of ['unlocked:1', 'unlocked:2', 'unlocked:3', 'seen:3', 'note:3', 'seen:2']) set(`lesson-${k}`, '1')
    migrateLevels()
    for (const k of ['unlocked:1', 'unlocked:2', 'unlocked:3', 'unlocked:4', 'seen:2', 'seen:4', 'note:4']) expect(get(`lesson-${k}`), k).toBe('1')
    expect(get('lesson-seen:3')).toBeNull()
    expect(get('lesson-note:3')).toBeNull()
  })

  it('unlocks for old Hard puzzles all solved, even if never recorded', () => {
    for (const id of ['b-hard-10x10', 'b-hard-15x15', 'b-hard-20x20', 'b-hard-30x30-3bv6o']) set(`puzzle:${id}`, { solved: true })
    migrateLevels()
    expect(get('lesson-unlocked:4')).toBe('1')
    expect(get('lesson-unlocked:3')).toBe('1')
  })

  it('leaves a fresh or locked player locked', () => {
    migrateLevels()
    expect(get('lesson-unlocked:3')).toBeNull()
    expect(get('lesson-unlocked:4')).toBeNull()
  })
})
