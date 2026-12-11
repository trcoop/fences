import { useCallback, useEffect, useState } from 'react'
import { DIFFICULTY_LABEL, DIFFICULTIES } from '../../engine/difficulty'
import { Button } from '../components/Button'
import { RuleExample } from '../hint/RuleExample'
import { WhyButton } from '../why/WhyButton'
import { canContinue } from './coach'
import { LESSONS } from './lessons'
import { TutorialBoard } from './TutorialBoard'

/** One level's short, interactive lesson. Next waits for the step's move; Skip and Back never wait. */
export function Tutorial({ level, onClose }: { level: number; onClose: () => void }) {
  const steps = LESSONS[level]
  const [i, setI] = useState(0)
  const step = steps[i]
  const last = i === steps.length - 1
  /** Steps finished once stay open to Next, even after Back. */
  const [doneSteps, setDoneSteps] = useState<ReadonlySet<number>>(() => new Set())
  const markDone = useCallback(() => setDoneSteps((s) => (s.has(i) ? s : new Set(s).add(i))), [i])
  const ready = canContinue(step, doneSteps.has(i))
  const why = step.why ?? step.board?.rule?.id ?? step.example
  const nextLabel = last ? 'Start playing' : 'Next'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const next = () => {
    if (!ready) return
    if (last) return onClose()
    setI(i + 1)
  }

  return (
    <div className="tutorial" role="dialog" aria-label={`${DIFFICULTY_LABEL[DIFFICULTIES[level]]} lesson`}>
      <header className="tut-head">
        <ol className="tut-dots" aria-label={`Step ${i + 1} of ${steps.length}`}>
          {steps.map((_, k) => (
            <li key={k} className={k === i ? 'is-on' : k < i ? 'is-past' : undefined} />
          ))}
        </ol>
        <button className="tut-skip" onClick={onClose}>
          Skip
        </button>
      </header>

      <div className="tut-body" key={i}>
        <h2>{step.title}</h2>
        <p>{step.text}</p>
        {step.board && <TutorialBoard step={step.board} praise={step.praise} next={nextLabel} onDone={markDone} />}
        {step.example && <RuleExample ruleId={step.example} />}
        {why && <WhyButton ruleId={why} />}
      </div>

      <footer className="tut-foot">
        {i > 0 && (
          <Button variant="ghost" onClick={() => setI(i - 1)}>
            Back
          </Button>
        )}
        <button className={`btn tut-next ${ready ? 'primary' : 'is-waiting'}`} onClick={next} disabled={!ready}>
          {ready ? nextLabel : 'Finish the step to continue'}
        </button>
      </footer>
    </div>
  )
}
