import { useEffect, useState } from 'react'
import { DIFFICULTY_LABEL, DIFFICULTIES } from '../../engine/difficulty'
import { Button } from '../components/Button'
import { RuleExample } from '../hint/RuleExample'
import { WhyButton } from '../why/WhyButton'
import { LESSONS } from './lessons'
import { TutorialBoard } from './TutorialBoard'

/** One level's short, interactive lesson. Skip is on every step. */
export function Tutorial({ level, onClose }: { level: number; onClose: () => void }) {
  const steps = LESSONS[level]
  const [i, setI] = useState(0)
  const step = steps[i]
  const last = i === steps.length - 1
  const [done, setDone] = useState(false)
  const why = step.why ?? step.board?.rule?.id ?? step.example

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const next = () => {
    if (last) return onClose()
    setI(i + 1)
    setDone(false)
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
        {step.board && <TutorialBoard step={step.board} onDone={() => setDone(true)} />}
        {step.example && <RuleExample ruleId={step.example} />}
        {why && <WhyButton ruleId={why} />}
        <p className={`tut-praise${done ? ' is-shown' : ''}`} aria-live="polite">
          {done ? step.praise : ' '}
        </p>
      </div>

      <footer className="tut-foot">
        {i > 0 && (
          <Button variant="ghost" onClick={() => (setI(i - 1), setDone(false))}>
            Back
          </Button>
        )}
        <Button variant={done || !step.board || step.board.look ? 'primary' : 'ghost'} onClick={next}>
          {last ? 'Start playing' : 'Next'}
        </Button>
      </footer>
    </div>
  )
}
