import type { Hint, Placement, RuleHint } from '../../engine/hints/types'
import type { Puzzle } from '../../engine/puzzle'
import { LOOKAHEAD_RULE, ruleById } from '../../engine/rules/index'
import type { HintMarks } from '../board/HintLayer'

/** One step of revealing a hint. The last stage of each hint applies it. */
export interface Stage {
  title: string
  text: string[]
  marks: HintMarks
  /** Rule to show an example of, if any. */
  ruleId?: string
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

function tally(ps: Placement[]): string {
  const lines = ps.filter((p) => p.mark === 1).length
  const xs = ps.filter((p) => p.mark === 2).length
  return [lines && count(lines, 'line'), xs && count(xs, 'cross', 'crosses')].filter(Boolean).join(' and ')
}

const markName = (m: number) => (m === 1 ? 'a line' : 'a cross')

/** "Look at the highlighted 3." and the like, from the player's own board. */
function where(p: Puzzle, h: RuleHint): string {
  if (h.ruleId === 'inside-outside') return 'Follow the highlighted cells from one side of the edge to the other.'
  if (h.ruleId === 'no-early-loop') return 'Look at the highlighted line piece and its two ends.'
  if (h.ruleId === 'dot-continue' && h.moves.length > 1) return 'Follow the line through the highlighted dots.'
  const clues = h.show.cells.map((c) => p.clues[c]).filter((c) => c != null)
  if (clues.length === 1) return `Look at the highlighted ${clues[0]}.`
  if (clues.length > 1) return `Look at the highlighted ${clues[0]}s.`
  if (h.show.dots.length) return 'Look at the highlighted dot.'
  return 'Look at the highlighted area.'
}

/** What travels along a chain, in the player's words. */
function chainText(c: NonNullable<RuleHint['chain']>): string[] {
  if (c.threes)
    return [
      'These two 3s are on one diagonal with only 2s between them.',
      'If one 3 had both lines in the corner facing the other, that would pass along the 2s and leave the other 3 only two sides.',
    ]
  const corner = (odd?: boolean) => (odd ? 'exactly one of the two edges is a line' : 'the two edges match (both lines or both crosses)')
  return [
    `At one end of the dashed path there is a corner where ${corner(c.startOdd)}.`,
    'Pass it along: through a dot the opposite corner matches. Across a 2 it stays the same; across a 1 or 3 it flips.',
    `So at the other end, ${corner(c.endOdd)}.`,
  ]
}

/** The count behind "even ends", in the player's words. */
function sectionText(s: NonNullable<RuleHint['section']>): string[] {
  const n = s.ends.length
  const ends = n === 0 ? 'There are no loose line ends inside.' : `Count the loose line ends inside: ${Array.from({ length: n }, (_, i) => i + 1).join(', ')}.`
  return [
    'Look at the outlined section. Every way out of it is decided except one.',
    ends,
    'Each end must join another end inside, or leave by the open way out. Ends join in pairs.',
    n % 2
      ? `${n} is odd, so one end is left over: the way out must be a line.`
      : `${n === 0 ? 'None' : n} is even, so the ends can all pair up inside: the way out must be a cross.`,
  ]
}

/** The stages for a hint, from "where to look" to the step that applies it. */
export function hintStages(p: Puzzle, h: Hint): Stage[] {
  const look: Stage = {
    title: 'Hint',
    text: ['Look in the highlighted area. Can you see what must go there?'],
    marks: { frame: h.focus },
  }

  if (h.kind === 'rule') {
    const rule = ruleById(h.ruleId)!
    const body = h.chain ? chainText(h.chain) : h.section ? sectionText(h.section) : [where(p, h), rule.explain]
    const lead = h.prep.length
      ? [`First, ${count(h.prep.length, 'cross', 'crosses')} that you can already add: a finished number (like a 0) or a full dot takes no more lines, so its other sides are crosses.`, 'With those crosses in place:']
      : []
    const text = [...lead, ...body, `So: ${tally(h.moves)}.`]
    return [
      look,
      {
        title: rule.name,
        text,
        marks: { cells: h.show.cells, dots: h.chain ? [] : h.section ? h.section.ends : h.show.dots, numbers: h.section?.ends, section: h.section?.dots, trail: h.chain?.dots, reasons: h.show.edges, ghosts: [...h.prep, ...h.moves] },
        ruleId: rule.id,
      },
    ]
  }

  const assumed: Placement[] = [h.assume]
  const stages: Stage[] = [
    look,
    {
      title: LOOKAHEAD_RULE.name,
      text: [
        'No single rule decides anything here, so try one way.',
        `Suppose the highlighted edge is ${markName(h.assume.mark)}.`,
      ],
      marks: { assumed: [...assumed], ghosts: h.prep },
      ruleId: LOOKAHEAD_RULE.id,
    },
  ]
  h.steps.forEach((s, i) => {
    const rule = ruleById(s.ruleId)
    for (const m of h.steps[i - 1]?.moves ?? []) assumed.push(m)
    stages.push({
      title: `${LOOKAHEAD_RULE.name}: step ${i + 1} of ${h.steps.length}`,
      text: [`Then ${rule ? rule.name.toLowerCase() : 'a rule'}: ${tally(s.moves) || 'it no longer fits'}.`],
      marks: { assumed: [...assumed], cells: s.cells, ghosts: s.moves },
      ruleId: s.ruleId,
    })
  })
  const all = [h.assume, ...h.steps.flatMap((s) => s.moves)]
  stages.push({
    title: 'Contradiction',
    text: [h.broken.reason, `So the edge can’t be ${markName(h.assume.mark)}: it must be ${markName(h.moves[0].mark)}.`],
    marks: { assumed: all, bad: h.broken, ghosts: h.prep },
    ruleId: LOOKAHEAD_RULE.id,
  })
  return stages
}
