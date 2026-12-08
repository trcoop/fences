import { adjacentThrees } from './adjacentThrees'
import { cellDone } from './cellDone'
import { cellFill } from './cellFill'
import { chaining } from './chaining'
import { closedCorner } from './closedCorner'
import { diagonalThrees } from './diagonalThrees'
import { dotContinue } from './dotContinue'
import { dotDeadEnd } from './dotDeadEnd'
import { dotFull } from './dotFull'
import { evenEnds } from './evenEnds'
import { insideOutside } from './insideOutside'
import { lineIntoOne } from './lineIntoOne'
import { lineIntoThree } from './lineIntoThree'
import { lineIntoTwo } from './lineIntoTwo'
import { noEarlyLoop } from './noEarlyLoop'
import type { Rule } from './types'

export * from './types'

/** Every rule, easiest first. The solver tries them in this order. */
export const RULES: Rule[] = [
  cellDone,
  cellFill,
  dotFull,
  dotDeadEnd,
  dotContinue,
  closedCorner,
  lineIntoThree,
  lineIntoOne,
  adjacentThrees,
  diagonalThrees,
  noEarlyLoop,
  lineIntoTwo,
  evenEnds,
  insideOutside,
  chaining,
]

/** Not a rule but a technique: assume a mark, follow the rules, and see it break. */
export const LOOKAHEAD_RULE = {
  id: 'fifty-fifty',
  name: '50/50',
  explain:
    'Try one way: assume this mark and follow the rules for a few steps. It leads to a contradiction, so the other way must be right.',
  level: 3,
}

export const ruleById = (id: string) => RULES.find((r) => r.id === id) ?? (id === LOOKAHEAD_RULE.id ? LOOKAHEAD_RULE : undefined)
