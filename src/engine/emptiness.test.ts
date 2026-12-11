import { describe, expect, it } from 'vitest'
import { largestCluster, mostInWindow, untouchedCluster, ZERO_CLUSTER_LIMIT } from './emptiness'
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
