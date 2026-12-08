import { useCallback, useEffect, useState } from 'react'
import type { Mark } from '../../engine/puzzle'
import { cycleMark } from '../../engine/rules'
import { Board } from '../board/Board'
import type { Seen, StepBoard } from './types'

const AIDS = { impossible: true, dimDone: true, pieceColors: false }
const NOTHING_SEEN: Seen = { line: false, cross: false, cleared: false, navigated: false }

export function TutorialBoard({ step, onDone }: { step: StepBoard; onDone: () => void }) {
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
      <Board puzzle={step.puzzle} marks={marks} solved={false} locked={false} fitKey={0} onTap={tap} aids={AIDS} onNavigate={navigate} hint={finished ? undefined : step.show} />
    </div>
  )
}
