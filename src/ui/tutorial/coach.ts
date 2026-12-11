import { edgeIndex } from '../../engine/board'
import type { Placement } from '../../engine/hints/types'
import type { Mark, Puzzle } from '../../engine/puzzle'
import type { HintMarks } from '../board/HintLayer'
import { shadeCue, TO_LINES, type ShadingNow } from './shadeCoach'
import type { ChainLink, Seen, Step, StepBoard } from './types'

/** What to do next on a step's board: the sides to point at, and a short line saying how. */
export interface NextMove {
  edges: number[]
  say: string
  /** Where to look for this move, if not the step's own highlights. */
  show?: HintMarks
  /** Cells to shade next (shading steps). */
  cells?: number[]
  /** The shade button should be tapped first. */
  toggle?: boolean
}

/** Next waits only for a step that asks for a move. */
export const canContinue = (step: Step, done: boolean) => done || !step.board || !!step.board.look

const wanted = (b: StepBoard) => new Map((b.expect ?? []).map((p) => [p.edge, p.mark]))

const linkDone = (l: ChainLink, marks: Mark[]) => l.moves.every((p) => marks[p.edge] === p.mark)

/** A chain's first move not yet made. */
const currentLink = (b: StepBoard, marks: Mark[]) => b.chain?.find((l) => !linkDone(l, marks))

/** Sides of a chain's later moves: until the moves before them are made, they can't be known yet. */
function laterEdges(b: StepBoard, marks: Mark[]): Set<number> {
  const out = new Set<number>()
  if (!b.chain) return out
  const now = b.chain.findIndex((l) => !linkDone(l, marks))
  if (now < 0) return out
  for (const l of b.chain.slice(now + 1)) for (const p of l.moves) out.add(p.edge)
  for (const p of b.chain[now].moves) out.delete(p.edge)
  return out
}

/**
 * Sides changed from the start that the step doesn't ask for (or, in a chain, not yet).
 * A line on its way to an asked-for x is fine.
 */
export function wrongEdges(b: StepBoard, marks: Mark[]): number[] {
  if (!b.expect) return []
  const want = wanted(b)
  const later = laterEdges(b, marks)
  const out: number[] = []
  marks.forEach((m, e) => {
    if (m === b.start[e]) return
    const w = want.get(e)
    if (!later.has(e) && (w === m || (w === 2 && m === 1))) return
    out.push(e)
  })
  return out
}

/** A calm word after a wrong tap: what it was, and how to undo it. */
export function wrongNote(b: StepBoard, marks: Mark[]): string | null {
  const e = wrongEdges(b, marks)[0]
  if (e === undefined) return null
  if (laterEdges(b, marks).has(e)) return `Not quite: that one comes later. Tap it ${marks[e] === 1 ? 'twice' : 'once'} to clear it, then try the glowing side.`
  if (wanted(b).get(e) === 1) return 'Not quite: that side wants a line. Tap it to clear the x, then once more.'
  if (b.start[e] !== 0) return `Not quite: that side was right already. Tap it ${(b.start[e] - marks[e] + 3) % 3 === 1 ? 'once' : 'twice'} more to put it back.`
  if (marks[e] === 1) return 'Not quite: no line goes there. Tap it twice to clear it, then try the glowing side.'
  return 'Not quite: that x isn’t needed. Tap it once to clear it.'
}

/** A side in the middle of the board: the first one to try on a free-form step. */
const middleEdge = (p: Puzzle) => edgeIndex(p.width, p.height, 'v', Math.floor(p.width / 2), Math.floor((p.height - 1) / 2))

const SAY_FREE = ['Tap the glowing side for a line.', 'Tap it again for an x.', 'Tap it once more to clear it.']

const OFF: ShadingNow = { shades: [], on: false }

/**
 * The move to point at, or null once the step is done or needs none. Wrong taps
 * come first; then the asked-for shading, then the asked-for marks, each in the
 * order the step lists them (as its text does). Marks need shading off first.
 */
export function nextMove(b: StepBoard, marks: Mark[], seen: Seen, last: number | null, shading: ShadingNow = OFF): NextMove | null {
  if (b.look) return null
  const move = markMove(b, marks, seen, last, shading)
  return move && shading.on && !move.cells ? { edges: [], toggle: true, say: TO_LINES } : move
}

function markMove(b: StepBoard, marks: Mark[], seen: Seen, last: number | null, shading: ShadingNow): NextMove | null {
  const wrong = wrongEdges(b, marks)
  if (wrong.length) return { edges: wrong, say: 'Tap the glowing side to undo it.' }
  const shade = shadeCue(b, shading)
  if (shade) return { edges: [], ...shade }
  if (!b.expect) {
    if (seen.line && seen.cross && seen.cleared) return null
    const e = last ?? middleEdge(b.puzzle)
    return { edges: [e], say: SAY_FREE[marks[e]] }
  }
  const link = currentLink(b, marks)
  const left = (link?.moves ?? b.expect).filter((p) => marks[p.edge] !== p.mark)
  if (!left.length) return null
  const how = tapsFor(left, marks)
  return link ? { ...how, say: `${link.say} ${how.say}`, show: link.show } : how
}

/** The first unmet mark's kind (all lines, or all x's) in the step's own order. */
function tapsFor(left: Placement[], marks: Mark[]): NextMove {
  const xs = left[0].mark === 2 ? left.filter((p) => p.mark === 2) : []
  const now = (xs.length ? xs : left.filter((p) => p.mark === 1)).map((p) => p.edge)
  const many = now.length > 1
  if (!xs.length) return { edges: now, say: many ? 'Tap each glowing side for a line.' : 'Tap the glowing side for a line.' }
  if (now.every((e) => marks[e] === 1)) return { edges: now, say: many ? 'Tap each once more for an x.' : 'Tap it once more for an x.' }
  return { edges: now, say: many ? 'Tap each glowing side twice for an x.' : 'Tap the glowing side twice for an x.' }
}
