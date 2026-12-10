import { describe, expect, it } from 'vitest'
import { largestCluster, untouchedCluster, ZERO_CLUSTER_LIMIT } from './emptiness'
import { canColour, GREY, IN, OUT, randomRegion, regionClues, regionMarks, sidesOf } from './loop'
import { rng } from './random'
import { isSolved } from './rules'
import type { Mark } from './puzzle'

/** A board from rows of '.' (undecided), 'i' (inside) and 'o' (outside). */
const colours = (rows: string[]) => Uint8Array.from(rows.join(''), (ch) => (ch === 'i' ? IN : ch === 'o' ? OUT : GREY))

describe('sidesOf', () => {
  it('counts sides touching a colour, with off the board as outside', () => {
    const b = colours(['io.', 'iii', '...'])
    expect(sidesOf(3, 3, b, 0, OUT)).toBe(3) // left, top off the board; o to the right
    expect(sidesOf(3, 3, b, 4, IN)).toBe(2)
    expect(sidesOf(3, 3, b, 2, OUT)).toBe(3)
  })
})

describe('canColour', () => {
  it('needs a side touching the colour', () => {
    const b = colours(['.....', '.....', '..i..', '.....', '.....'])
    expect(canColour(5, 5, b, 7, IN)).toBe(true)
    expect(canColour(5, 5, b, 6, IN)).toBe(false) // only a corner touches
    expect(canColour(5, 5, b, 0, OUT)).toBe(true) // off the board is outside
    expect(canColour(5, 5, b, 6, OUT)).toBe(false)
  })

  it('refuses to close a ring or join at a corner only', () => {
    // Filling the gap would close a ring of inside cells round the middle.
    const ring = colours(['.....', '.iii.', '.ioi.', '.i.i.', '.....'])
    expect(canColour(5, 5, ring, 17, IN)).toBe(false)
    // Inside to the left and diagonally up-right, outside between: a corner join.
    const corner = colours(['.....', '...i.', '.i.o.', '.....', '.....'])
    expect(canColour(5, 5, corner, 12, IN)).toBe(false)
    // One run of inside cells is fine.
    const run = colours(['.....', '.ii..', '.i...', '.....', '.....'])
    expect(canColour(5, 5, run, 12, IN)).toBe(true)
  })

  it('keeps the outside joined through the edge of the board', () => {
    // A notch at the top edge joins the outside beyond the board.
    const b = colours(['i.i', 'iii', '...'])
    expect(canColour(3, 3, b, 1, OUT)).toBe(true)
    // A cell walled in by inside can't become an outside island.
    const hole = colours(['iii', 'i.i', 'iii'])
    expect(canColour(3, 3, hole, 4, OUT)).toBe(false)
  })
})

describe('randomRegion', () => {
  it('is deterministic for a seed', () => {
    expect(randomRegion(12, 9, rng(4))).toEqual(randomRegion(12, 9, rng(4)))
  })

  it('always gives one loop, about half inside, near every cell', () => {
    const r = rng(5)
    for (const [w, h] of [[5, 5], [7, 6], [10, 10], [15, 8], [25, 25], [50, 50], [50, 12]])
      for (let i = 0; i < 6; i++) {
        const inside = randomRegion(w, h, r)
        const marks = regionMarks(w, h, inside)
        expect(isSolved({ id: 't', width: w, height: h, clues: Array(w * h).fill(null) }, [...marks] as Mark[]), `${w}x${h} #${i}`).toBe(true)
        expect(untouchedCluster(w, h, marks), `${w}x${h} #${i}`).toBeLessThanOrEqual(ZERO_CLUSTER_LIMIT)
        const clues = regionClues(w, h, inside)
        expect(largestCluster(w, h, (c) => clues[c] === 0)).toBeLessThanOrEqual(ZERO_CLUSTER_LIMIT)
        if (w * h >= 100) {
          const share = inside.reduce((a, v) => a + v, 0) / (w * h)
          expect(share, `${w}x${h} #${i}`).toBeGreaterThan(0.4)
          expect(share, `${w}x${h} #${i}`).toBeLessThan(0.62)
          expect(clues.filter((c) => c === 0).length / (w * h)).toBeLessThan(0.08)
        }
      }
  })
})
