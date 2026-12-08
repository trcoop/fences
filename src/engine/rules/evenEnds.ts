import { CROSS, LINE, UNKNOWN, type Ctx, type Rule, type Section } from './types'

/** A section a person can take in at a glance. */
const MAX_DOTS = 12
/** Ways out already used by a line, besides the undecided one. */
const MAX_LINES_OUT = 3
/** It should look walled off by crosses, not just be one side of the board. */
const MIN_CROSSES = 2

/**
 * The section of `start` whose only undecided way out is `edge`: every dot
 * reachable by other undecided edges. Null if it is too big to see, `edge`
 * turns out not to leave it, or it isn't walled off.
 */
function sectionFrom(ctx: Ctx, start: number, edge: number, limit: number): Section | null {
  const { g, m, deg } = ctx
  const far = g.edgeDots[2 * edge] === start ? g.edgeDots[2 * edge + 1] : g.edgeDots[2 * edge]
  const dots = [start]
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i]
    for (let k = d * 4; k < d * 4 + 4; k++) {
      const e = g.dotEdges[k]
      if (e < 0 || e === edge || m[e] !== UNKNOWN) continue
      const next = g.edgeDots[2 * e] === d ? g.edgeDots[2 * e + 1] : g.edgeDots[2 * e]
      if (next === far) return null
      if (dots.includes(next)) continue
      if (dots.length >= limit) return null
      dots.push(next)
    }
  }
  if (dots.length < 2) return null
  const walls: number[] = []
  let crosses = 0, linesOut = 0
  for (const d of dots)
    for (let k = d * 4; k < d * 4 + 4; k++) {
      const e = g.dotEdges[k]
      if (e < 0 || m[e] === UNKNOWN) continue
      const next = g.edgeDots[2 * e] === d ? g.edgeDots[2 * e + 1] : g.edgeDots[2 * e]
      if (dots.includes(next)) continue
      walls.push(e)
      if (m[e] === LINE) linesOut++
      else crosses++
    }
  if (crosses < MIN_CROSSES || linesOut > MAX_LINES_OUT) return null
  return { dots, ends: dots.filter((d) => deg[d] === 1), walls }
}

/**
 * A loop that goes into a section must come out again, so the line ends inside
 * and the lines still to leave must pair up. With one undecided way out, an odd
 * number of ends means it is a line, an even number a cross.
 *
 * It decides nothing that inside/outside doesn't (the walls of a section are a
 * ring of cells), but it is much easier to see, so only hints and lessons use it.
 */
export const evenEnds: Rule = {
  id: 'even-ends',
  name: 'Even ends',
  explain:
    'A loop that goes into a section must come out again. So the loose line ends inside, together with the lines still to go out, always make an even number.',
  level: 2,
  scope: 'board',
  explainOnly: true,
  find(ctx) {
    const { g, m } = ctx
    let best: { edge: number; section: Section } | null = null
    for (let edge = 0; edge < g.edges; edge++) {
      if (m[edge] !== UNKNOWN) continue
      for (const start of [g.edgeDots[2 * edge], g.edgeDots[2 * edge + 1]]) {
        // Smallest first: only look for something shorter to explain than what we have.
        const section = sectionFrom(ctx, start, edge, best ? best.section.dots.length - 1 : MAX_DOTS)
        if (section) best = { edge, section }
      }
    }
    if (!best) return null
    const mark = best.section.ends.length % 2 ? LINE : CROSS
    return { ruleId: this.id, edges: [{ edge: best.edge, mark }], cells: [], section: best.section }
  },
}
