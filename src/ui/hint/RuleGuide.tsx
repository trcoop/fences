import { DIFFICULTIES, DIFFICULTY_LABEL } from '../../engine/difficulty'
import { LOOKAHEAD_RULE, RULES } from '../../engine/rules/index'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { cellEdges, edgeCount } from '../../engine/board'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { GOAL_TEXT } from './goal'
import { Mini, RuleExample } from './RuleExample'


// A 3x1 strip: two little loops (not allowed) and the one loop around everything.
const strip: Puzzle = { id: 'goal', width: 3, height: 1, clues: [null, null, null] }
const loops = (cells: number[][]): Mark[] => {
  const m = new Array<Mark>(edgeCount(3, 1)).fill(0)
  for (const [x0, x1] of cells)
    for (let x = x0; x <= x1; x++)
      for (const e of cellEdges(3, 1, x, 0)) m[e] = (m[e] === 1 ? 0 : 1) as Mark
  return m
}
const twoLoops = loops([[0, 0], [2, 2]])
const oneLoop = loops([[0, 2]])
const lineEdges = (m: Mark[]) => m.flatMap((v, e) => (v === 1 ? [e] : []))

/** Every rule the hints use, easiest first, each with its example. */
export function RuleGuide({ onClose }: { onClose: () => void }) {
  const all = [...RULES, LOOKAHEAD_RULE]
  return (
    <Sheet
      label="Rule guide"
      className="settings rule-guide"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <h2>Rules</h2>
      <article className="guide-rule">
        <h4>The goal</h4>
        <p>{GOAL_TEXT} Each number says how many of its four sides the loop uses.</p>
        <div className="rule-example">
          <Mini puzzle={strip} marks={twoLoops} hint={{ bad: { cells: [], dots: [], edges: lineEdges(twoLoops) } }} label="Not allowed: two loops" />
          <Mini puzzle={strip} marks={oneLoop} hint={{}} label="One loop" />
        </div>
      </article>
      {DIFFICULTIES.slice(0, 3).map((d, level) => (
        <section key={d}>
          <h3>From {DIFFICULTY_LABEL[d]}</h3>
          {all
            .filter((r) => r.level === level)
            .map((r) => (
              <article key={r.id} className="guide-rule">
                <h4>{r.name}</h4>
                <p>{r.explain}</p>
                <RuleExample ruleId={r.id} />
              </article>
            ))}
        </section>
      ))}
    </Sheet>
  )
}
