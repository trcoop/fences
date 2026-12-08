import { useCallback, useEffect, useState } from 'react'
import { cycleMark } from '../../engine/rules'
import type { Mark } from '../../engine/puzzle'
import { Board } from '../board/Board'
import { Button } from '../components/Button'
import { STEPS, type Seen, type StepBoard } from './steps'

const NO_AIDS = { impossible: true, dimDone: true, overview: false, pieceColors: false }
const NOTHING_SEEN: Seen = { line: false, cross: false, cleared: false, navigated: false }

/** A short, interactive guide. Skip is on every step. */
export function Tutorial({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const last = i === STEPS.length - 1
  const [done, setDone] = useState(false)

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
    <div className="tutorial" role="dialog" aria-label="How to play">
      <header className="tut-head">
        <ol className="tut-dots" aria-label={`Step ${i + 1} of ${STEPS.length}`}>
          {STEPS.map((_, k) => (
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
        <Button variant={done || !step.board ? 'primary' : 'ghost'} onClick={next}>
          {last ? 'Start playing' : 'Next'}
        </Button>
      </footer>
    </div>
  )
}

function TutorialBoard({ step, onDone }: { step: StepBoard; onDone: () => void }) {
  const [marks, setMarks] = useState<Mark[]>(step.start)
  const [seen, setSeen] = useState<Seen>(NOTHING_SEEN)

  const tap = useCallback((e: number) => {
    setMarks((m) => {
      const next = m.slice()
      next[e] = cycleMark(m[e])
      setSeen((s) => ({ ...s, line: s.line || next[e] === 1, cross: s.cross || next[e] === 2, cleared: s.cleared || (m[e] === 2 && next[e] === 0) }))
      return next
    })
  }, [])
  const navigate = useCallback(() => setSeen((s) => (s.navigated ? s : { ...s, navigated: true })), [])

  const finished = step.done(marks, seen)
  useEffect(() => {
    if (finished) onDone()
  }, [finished, onDone])

  return (
    <div className="tut-board">
      <Board puzzle={step.puzzle} marks={marks} solved={false} locked={false} fitKey={0} onTap={tap} aids={NO_AIDS} onNavigate={navigate} />
    </div>
  )
}
