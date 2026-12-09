import { useMemo } from 'react'
import { contextFor } from '../../engine/context'
import { RULE_EXAMPLES } from '../../engine/hints/examples'
import { hintFor } from '../../engine/hints/hint'
import type { Placement } from '../../engine/hints/types'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { RULES } from '../../engine/rules/index'
import { BoardArt } from '../board/BoardArt'
import { HintLayer, type HintMarks } from '../board/HintLayer'

export function Mini({ puzzle, marks, hint, label }: { puzzle: Puzzle; marks: Mark[]; hint: HintMarks; label: string }) {
  const { width: w, height: h } = puzzle
  return (
    <figure className="mini">
      <svg viewBox={`-0.6 -0.6 ${w + 1.2} ${h + 1.2}`} className="board-svg mini-svg" role="img" aria-label={label}>
        <BoardArt puzzle={puzzle} marks={marks} />
        <HintLayer w={w} h={h} marks={hint} />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

const withMarks = (marks: Mark[], ps: Placement[]) => {
  const out = marks.slice()
  for (const p of ps) out[p.edge] = p.mark
  return out
}

/** A rule's tiny illustrated example: before, and after the rule is applied. */
export function RuleExample({ ruleId }: { ruleId: string }) {
  const ex = RULE_EXAMPLES[ruleId]
  const shown = useMemo(() => {
    if (!ex) return null
    const rule = RULES.find((r) => r.id === ruleId)
    if (rule) {
      const d = rule.find(contextFor(ex.puzzle, ex.marks), ex.at)
      if (!d) return null
      const dots = rule.scope === 'dot' ? [ex.at] : []
      return {
        before: { cells: d.cells, dots: d.section?.ends ?? dots, numbers: d.section?.ends, reasons: d.section?.walls, trail: d.chain?.dots, section: d.section?.dots },
        after: { marks: withMarks(ex.marks, d.edges), hint: { cells: d.cells, dots, trail: d.chain?.dots, section: d.section?.dots, ghosts: d.edges } },
      }
    }
    // The 50/50: the assumption and where it breaks, then the other way.
    const h = hintFor(ex.puzzle, ex.marks, null)
    if (h?.kind !== 'fifty') return null
    const tried = [h.assume, ...h.steps.flatMap((s) => s.moves)]
    return {
      before: { assumed: tried, bad: h.broken },
      after: { marks: withMarks(ex.marks, [...h.prep, ...h.moves]), hint: { ghosts: h.moves } },
      fifty: true,
    }
  }, [ex, ruleId])
  if (!ex || !shown) return null
  return (
    <div className="rule-example">
      <Mini puzzle={ex.puzzle} marks={ex.marks} hint={shown.before} label={'fifty' in shown ? 'Suppose… it breaks' : 'Before'} />
      <span className="mini-arrow" aria-hidden>
        →
      </span>
      <Mini puzzle={ex.puzzle} marks={shown.after.marks} hint={shown.after.hint} label={'fifty' in shown ? 'So the other way' : 'After'} />
    </div>
  )
}
