import { describe, expect, it } from 'vitest'
import { apply, newGame, undo } from './history'

// Stand-in for auto-cross: while edge 0 is a line, cross edge 1; always cross edge 2.
const extra = (marks: number[]) => (marks[0] === 1 ? [1, 2] : [2])

describe('tapping the same edge again', () => {
  it('takes back the crosses the previous tap added', () => {
    const line = apply(newGame(4), 0, extra)
    expect(line.marks).toEqual([1, 2, 2, 0])
    const cross = apply(line, 0, extra)
    expect(cross.marks).toEqual([2, 0, 2, 0])
  })

  it('keeps tracking a cross that still applies, through the next tap', () => {
    const cross = apply(apply(newGame(4), 0, extra), 0, extra)
    expect(apply(cross, 0).marks).toEqual([0, 0, 0, 0])
  })

  it('undoes one tap at a time', () => {
    const cross = apply(apply(newGame(4), 0, extra), 0, extra)
    expect(undo(cross).marks).toEqual([1, 2, 2, 0])
  })

  it('leaves them once another edge has been tapped', () => {
    const other = apply(apply(newGame(4), 0, extra), 3)
    expect(apply(other, 0).marks).toEqual([2, 2, 2, 1])
  })
})
