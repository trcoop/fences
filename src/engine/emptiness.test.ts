import { describe, expect, it } from 'vitest'
import { BARE_LIMIT, bareAround, bareWindow, largestCluster, mostInWindow, untouchedCluster, ZERO_CLUSTER_LIMIT } from './emptiness'
import { regionMarks } from './loop'
import type { Puzzle } from './puzzle'

/** A puzzle from rows of '.' (no clue) and digits. */
const board = (rows: string[]): Puzzle => ({
  id: 't',
  width: rows[0].length,
  height: rows.length,
  clues: rows.join('').split('').map((c) => (c === '.' ? null : Number(c))),
})

describe('mostInWindow', () => {
  it('counts the fullest k × k window', () => {
    const p = board(['1.1..', '.....', '1.1.1', '11111'])
    expect(mostInWindow(5, 4, 2, (c) => p.clues[c] == null)).toBe(4)
    expect(mostInWindow(5, 4, 3, (c) => p.clues[c] == null)).toBe(7)
    expect(mostInWindow(5, 4, 4, (c) => p.clues[c] == null)).toBe(9)
  })
})

describe('bare window', () => {
  it('allows at most 5 blank-or-0 cells in any 3 × 3 window', () => {
    expect(BARE_LIMIT).toBe(5)
  })

  it('counts 0s as bare, like blanks', () => {
    // Four blanks and two 0s: six bare cells, though only four lack a clue.
    const p = board(['11111', '1.0.1', '1..01', '11111', '11111'])
    expect(bareWindow(p)).toBe(6)
    expect(bareAround(5, 5, 1 * 5 + 1, p.clues)).toBe(true)
    // The same with the 0s as 2s is fine.
    const q = board(['11111', '1.2.1', '1..21', '11111', '11111'])
    expect(bareWindow(q)).toBe(4)
    expect(bareAround(5, 5, 1 * 5 + 1, q.clues)).toBe(false)
  })

  it('only looks at windows holding the cell', () => {
    const p = board(['.......', '.......', '.......', '1111111', '1111111', '1111111', '1111111'])
    expect(bareAround(7, 7, 6 * 7 + 6, p.clues)).toBe(false)
    expect(bareAround(7, 7, 0, p.clues)).toBe(true)
  })
})

describe('largestCluster', () => {
  it('measures the biggest side-joined group, not diagonal ones', () => {
    const p = board(['00.1', '1001', '0.10', '01.0'])
    const zero = (c: number) => p.clues[c] === 0
    expect(largestCluster(4, 4, zero)).toBe(4)
    // Diagonal neighbours do not join.
    const q = board(['01', '10'])
    expect(largestCluster(2, 2, (c) => q.clues[c] === 0)).toBe(1)
    expect(largestCluster(2, 2, () => false)).toBe(0)
  })
})

describe('untouchedCluster', () => {
  it('measures the largest group of cells the loop never touches', () => {
    expect(ZERO_CLUSTER_LIMIT).toBe(3)
    // The loop round a 2 × 2 in the corner of a 5 × 5 touches those 4 cells and 4 beside them.
    const inside = new Uint8Array(25)
    for (const c of [0, 1, 5, 6]) inside[c] = 1
    expect(untouchedCluster(5, 5, regionMarks(5, 5, inside))).toBe(17)
  })
})
