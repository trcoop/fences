import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Mark } from '../../engine/puzzle'
import { cycleMark } from '../../engine/rules'
import { Board } from '../board/Board'
import { nextMove, wrongNote } from './coach'
import { TurnCue } from './TurnCue'
import type { Seen, StepBoard } from './types'
import { useIdle } from './useIdle'

const AIDS = { impossible: true, dimDone: true, pieceColors: false }
const NOTHING_SEEN: Seen = { line: false, cross: false, cleared: false }
/** Seconds without a tap before the cue grows a little. */
const NUDGE_MS = 8000

/** A lesson's board: the cue above, the next move glowing, and praise or a calm hint below. */
interface Props {
  step: StepBoard
  praise?: string
  /** The continue button's label, for the cue once done. */
  next: string
  onDone: () => void
}

export function TutorialBoard({ step, praise, next, onDone }: Props) {
  const [marks, setMarks] = useState<Mark[]>(step.start)
  const [seen, setSeen] = useState<Seen>(NOTHING_SEEN)
  const [last, setLast] = useState<number | null>(null)

  const tap = useCallback((e: number) => {
    setLast(e)
    setMarks((m) => {
      const next = m.slice()
      next[e] = cycleMark(m[e])
      setSeen((s) => ({ ...s, line: s.line || next[e] === 1, cross: s.cross || next[e] === 2, cleared: s.cleared || (m[e] === 2 && next[e] === 0) }))
      return next
    })
  }, [])

  const finished = step.done(marks, seen)
  useEffect(() => {
    if (finished) onDone()
  }, [finished, onDone])

  const move = finished ? null : nextMove(step, marks, seen, last)
  const note = finished ? null : wrongNote(step, marks)
  const nudge = useIdle(NUDGE_MS, marks)
  const hint = useMemo(
    () => (finished ? undefined : { ...(move?.show ?? step.show), pulse: move?.edges, pulseStrong: nudge }),
    [finished, step.show, move?.show, move?.edges.join(), nudge], // eslint-disable-line react-hooks/exhaustive-deps
  )

  return (
    <>
      {!step.look && <TurnCue say={move?.say ?? null} done={finished} nudge={nudge} next={next} />}
      <div className="tut-board">
        <Board puzzle={step.puzzle} marks={marks} solved={false} locked={!!step.look} fitKey={0} onTap={tap} aids={AIDS} hint={hint} />
      </div>
      {!step.look && (
        <p className={`tut-praise${finished ? ' is-shown' : note ? ' is-shown is-note' : ''}`} aria-live="polite">
          {finished ? praise : note ?? ' '}
        </p>
      )}
    </>
  )
}
