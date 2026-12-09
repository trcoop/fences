import { describe, expect, it } from 'vitest'
import { codeFromText, decodePuzzle, encodePuzzle, sharedId } from './share'
import { PUZZLES } from './puzzles'
import { generate } from './generate'
import type { Puzzle } from './puzzle'

const same = (a: Puzzle, b: Puzzle) => a.width === b.width && a.height === b.height && a.difficulty === b.difficulty && a.clues.join() === b.clues.join()

describe('share codes', () => {
  it('round-trips built-in puzzles', () => {
    for (const p of PUZZLES) {
      const q = decodePuzzle(encodePuzzle(p))
      expect(q && same(p, q)).toBe(true)
    }
  })

  it('round-trips odd and non-square sizes, up to 50x50', () => {
    for (const [w, h] of [[5, 7], [9, 5], [50, 50]]) {
      const clues = Array.from({ length: w * h }, (_, i) => (i % 7 === 0 ? null : i % 4)) as (number | null)[]
      const p: Puzzle = { id: 'x', width: w, height: h, clues, difficulty: 'hard' }
      const code = encodePuzzle(p)
      expect(code).toMatch(/^[0-9a-zA-Z]+$/)
      expect(same(p, decodePuzzle(code)!)).toBe(true)
    }
  })

  it('is short for small boards', () => {
    const p = generate({ width: 7, height: 7, difficulty: 'medium', seed: 3 })
    expect(encodePuzzle(p).length).toBeLessThan(35)
  })

  it('gives the same puzzle the same id, whatever it was called', () => {
    const p = PUZZLES[0]
    expect(sharedId(p)).toBe(sharedId({ ...p, id: 'other' }))
    expect(sharedId(p)).toMatch(/^s-[\w-]+$/)
    expect(sharedId(p)).not.toBe(sharedId(PUZZLES[1]))
  })

  it('rejects bad codes', () => {
    const good = encodePuzzle(PUZZLES[0])
    const bad = [
      '',
      'hello',
      good.slice(0, -1),
      good + 'A',
      good.replace(/x/, 'y'),
      // A changed clue fails the checksum.
      good.slice(0, 6) + (good[6] === 'B' ? 'C' : 'B') + good.slice(7),
      '4x4bAAAAAAAAaa',
      '51x5b' + 'A'.repeat(128) + 'aa',
      '5x5q' + 'A'.repeat(13) + 'aa',
    ]
    for (const c of bad) expect(decodePuzzle(c), c).toBeNull()
  })

  it('finds a code in a pasted link or text', () => {
    const code = encodePuzzle(PUZZLES[0])
    expect(codeFromText(`  ${code}\n`)).toBe(code)
    expect(codeFromText(`Try this: https://trcoop.github.io/fences/#/s/${code}`)).toBe(code)
    expect(codeFromText('nothing here')).toBe('nothing here')
  })
})
