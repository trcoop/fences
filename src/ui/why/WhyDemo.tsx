import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ruleById } from '../../engine/rules/index'
import { whyDemo } from '../../engine/rules/why'
import { whyFrames } from '../../engine/rules/whyFrames'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { Mini } from '../hint/RuleExample'
import { useEscapeFirst } from './useEscapeFirst'

/** A rule's demo, one step at a time, over whatever opened it. */
export function WhyDemo({ ruleId, onClose }: { ruleId: string; onClose: () => void }) {
  const frames = useMemo(() => whyFrames(whyDemo(ruleId) ?? []), [ruleId])
  const [i, setI] = useState(0)
  useEscapeFirst(onClose)
  const f = frames[i]
  if (!f) return null
  const last = i === frames.length - 1
  return createPortal(
    <Sheet
      label="Why?"
      className="why"
      onClose={onClose}
      actions={
        <>
          <Button variant="ghost" onClick={i ? () => setI(i - 1) : onClose}>
            {i ? 'Back' : 'Close'}
          </Button>
          <Button variant="primary" onClick={last ? onClose : () => setI(i + 1)}>
            {last ? 'Done' : 'Next'}
          </Button>
        </>
      }
    >
      <h2>Why? {ruleById(ruleId)?.name}</h2>
      <div className={`why-frame is-${f.kind}`}>
        <Mini puzzle={f.puzzle} marks={f.marks} hint={{ cells: f.cells, trail: f.trail, section: f.section, dots: f.dots, numbers: f.numbers, reasons: f.reasons, assumed: f.assumed, ghosts: f.ghosts, bad: f.bad }} label={f.tag} />
      </div>
      <p className="why-text">{f.text}</p>
      <p className="why-count">
        {i + 1} of {frames.length}
      </p>
    </Sheet>,
    document.body,
  )
}
