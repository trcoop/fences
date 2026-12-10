import { describe, expect, it } from 'vitest'
import { blobAround, CLUE_BLOB_LIMIT, clueBlob, mostInWindow } from './emptiness'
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

describe('clue blob', () => {
  it('allows at most 6 cells without a clue in any 3 × 3 window', () => {
    expect(CLUE_BLOB_LIMIT).toBe(6)
  })

  it('catches blobs that are not squares', () => {
    // A 3 × 3 with two clued corners: no blank 3 × 3 square, but 7 blank cells.
    const corners = board(['11111', '1.1.1', '1...1', '1..11', '11111'])
    expect(clueBlob(corners)).toBe(7)
    expect(blobAround(5, 5, 2 * 5 + 2, corners.clues)).toBe(true)
    // An L of blanks, three clues in the window.
    const ell = board(['11111', '1.111', '1.111', '1...1', '11111'])
    expect(clueBlob(ell)).toBe(5)
    expect(blobAround(5, 5, 2 * 5 + 2, ell.clues)).toBe(false)
  })

  it('only looks at windows holding the cell', () => {
    const p = board(['.......', '.......', '.......', '1111111', '1111111', '1111111', '1111111'])
    expect(blobAround(7, 7, 6 * 7 + 6, p.clues)).toBe(false)
    expect(blobAround(7, 7, 0, p.clues)).toBe(true)
  })
})
