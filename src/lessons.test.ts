import { beforeEach, describe, expect, it } from 'vitest'
import { edgeCount } from './engine/board'
import { newGame } from './engine/history'
import type { Puzzle } from './engine/puzzle'
import { PUZZLES } from './engine/puzzles'
import { lessonOnOpen, markLessonSeen, markNoteSeen, unlockedLevels } from './lessons'
import { removeGame, saveGame } from './storage'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.has(k) ? this.data.get(k)! : null }
  setItem(k: string, v: string) { this.data.set(k, String(v)) }
  removeItem(k: string) { this.data.delete(k) }
}

beforeEach(() => {
  ;(globalThis as { localStorage?: unknown }).localStorage = new MemoryStorage()
})

const save = (p: Puzzle, solved: boolean) => saveGame(p, newGame(edgeCount(p.width, p.height)), solved)
const of = (difficulty: string) => PUZZLES.filter((p) => p.difficulty === difficulty)

describe('lesson unlocking', () => {
  it('starts with only Beginner', () => {
    expect(unlockedLevels()).toEqual([0])
  })

  it('needs every built-in puzzle of the previous level', () => {
    const [last, ...rest] = of('beginner')
    rest.forEach((p) => save(p, true))
    expect(unlockedLevels()).toEqual([0])
    save(last, true)
    expect(unlockedLevels()).toEqual([0, 1])
    of('easy').forEach((p) => save(p, true))
    expect(unlockedLevels()).toEqual([0, 1, 2])
    of('medium').forEach((p) => save(p, true))
    expect(unlockedLevels()).toEqual([0, 1, 2, 3])
    of('hard').forEach((p) => save(p, true))
    expect(unlockedLevels()).toEqual([0, 1, 2, 3, 4])
  })

  it('never re-locks when progress is cleared or removed', () => {
    of('beginner').forEach((p) => save(p, true))
    expect(unlockedLevels()).toEqual([0, 1])
    of('beginner').forEach((p) => removeGame(p.id))
    expect(unlockedLevels()).toEqual([0, 1])
  })

  it('opens an unlocked lesson once', () => {
    of('beginner').forEach((p) => save(p, true))
    expect(lessonOnOpen(1)).toBe('lesson')
    markLessonSeen(1)
    expect(lessonOnOpen(1)).toBeNull()
  })

  it('notes a locked level once, and still opens its lesson after unlocking', () => {
    expect(lessonOnOpen(1)).toBe('note')
    markNoteSeen(1)
    expect(lessonOnOpen(1)).toBeNull()
    expect(lessonOnOpen(2)).toBe('note')
    of('beginner').forEach((p) => save(p, true))
    expect(lessonOnOpen(1)).toBe('lesson')
  })

  it('treats the first tutorial as the Beginner lesson', () => {
    expect(lessonOnOpen(0)).toBe('lesson')
    markLessonSeen(0)
    expect(lessonOnOpen(0)).toBeNull()
  })
})
