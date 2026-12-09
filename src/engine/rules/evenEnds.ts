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
  // A dot the line only passes through, between dots of the section, belongs to it too:
  // its ways out are all decided, and leaving it out would punch a hole in the outline.
  for (let i = 0; i < dots.length; i++)
    for (let k = dots[i] * 4; k < dots[i] * 4 + 4; k++) {
      const e = g.dotEdges[k]
      if (e < 0 || m[e] !== LINE) continue
      const next = g.edgeDots[2 * e] === dots[i] ? g.edgeDots[2 * e + 1] : g.edgeDots[2 * e]
      if (dots.includes(next) || next === far) continue
      let inside = true
      for (let j = next * 4; j < next * 4 + 4; j++) {
        const f = g.dotEdges[j]
        if (f < 0 || m[f] === CROSS) continue
        const other = g.edgeDots[2 * f] === next ? g.edgeDots[2 * f + 1] : g.edgeDots[2 * f]
        if (m[f] === UNKNOWN || !dots.includes(other)) inside = false
      }
      if (inside) dots.push(next)
    }
  if (dots.length > limit) return null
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
  // In reading order, so they can be numbered 1, 2, 3… top to bottom.
  return { dots, ends: dots.filter((d) => deg[d] === 1).sort((a, b) => a - b), walls }
}

/**
 * Count the loose line ends in a walled-off section. Each end must join another end
 * inside, or leave by a way out, and ends join two at a time. So with one undecided way
 * out, an odd count means it is a line, an even count a cross. (A line already going
 * out through a wall is no extra count: it is what put one of the ends inside.)
 *
 * It decides nothing that inside/outside doesn't. The ends inside a set of dots have the
 * same parity as the lines leaving it, and the edges leaving it are a closed ring of cells
 * (plus the outside). Every edge on that ring but one is decided, so inside/outside can walk
 * round the ring from one side of the last edge to the other. Only hints and lessons use
 * it, because counting is much easier to see.
 */
export const evenEnds: Rule = {
  id: 'even-ends',
  name: 'Even ends',
  explain:
    'Count the loose line ends inside a walled-off section. Each must join another end inside, or leave by a way out, and ends join in pairs. So with one way out left: an odd count means a line goes out, an even count means an x.',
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
