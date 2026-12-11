import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Mark } from '../../engine/puzzle'
import { cycleMark } from '../../engine/rules'
import { noShades } from '../../engine/shading'
import { Board } from '../board/Board'
import { ShadeToggle } from '../game/ShadeToggle'
import { useShading } from '../game/useShading'
import { nextMove, wrongNote } from './coach'
import { shadeNote, shadesDone } from './shadeCoach'
import { TurnCue } from './TurnCue'
import type { Seen, StepBoard } from './types'
import { useIdle } from './useIdle'

const AIDS = { impossible: true, dimDone: true, pieceColors: false }
const NOTHING_SEEN: Seen = { line: false, cross: false, cleared: false }
/** Seconds without a tap before the cue grows a little. */
const NUDGE_MS = 8000

/**
 * A lesson's board: the cue above, the next move glowing, and praise or a calm
 * hint below. A shading step adds the game's shade button under the board.
 */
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
  const [lesson] = useState(() => ({ shades: step.shade?.start ?? noShades(step.puzzle.width * step.puzzle.height), on: !!step.shade?.on }))
  const shading = useShading(step.puzzle, 0, lesson)
  const now = useMemo(() => ({ shades: shading.shades, on: shading.on }), [shading.shades, shading.on])

  const tap = useCallback((e: number) => {
    setLast(e)
    setMarks((m) => {
      const next = m.slice()
      next[e] = cycleMark(m[e])
      setSeen((s) => ({ ...s, line: s.line || next[e] === 1, cross: s.cross || next[e] === 2, cleared: s.cleared || (m[e] === 2 && next[e] === 0) }))
      return next
    })
  }, [])

  const finished = step.done(marks, seen) && shadesDone(step, shading.shades)
  useEffect(() => {
    if (finished) onDone()
  }, [finished, onDone])

  const move = finished ? null : nextMove(step, marks, seen, last, now)
  const note = finished ? null : (wrongNote(step, marks) ?? shadeNote(step, shading.shades))
  const nudge = useIdle(NUDGE_MS, useMemo(() => ({}), [marks, now])) // eslint-disable-line react-hooks/exhaustive-deps
  const hint = useMemo(
    () => (finished ? undefined : { ...(move?.show ?? step.show), pulse: move?.edges, pulseCells: move?.cells, pulseStrong: nudge }),
    [finished, step.show, move?.show, move?.edges.join(), move?.cells?.join(), nudge], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const shade = step.shade && !step.look

  return (
    <>
      {!step.look && <TurnCue say={move?.say ?? null} done={finished} nudge={nudge} next={next} />}
      <div className="tut-board">
        <Board
          puzzle={step.puzzle}
          marks={marks}
          solved={false}
          locked={!!step.look}
          fitKey={0}
          onTap={tap}
          aids={AIDS}
          hint={hint}
          shades={step.shade ? shading.shades : undefined}
          painter={shade && shading.on ? shading.painter : undefined}
        />
      </div>
      {shade && (
        <div className="tut-tools">
          <ShadeToggle on={shading.on} onToggle={shading.toggle} glow={!!move?.toggle} />
        </div>
      )}
      {!step.look && (
        <p className={`tut-praise${finished ? ' is-shown' : note ? ' is-shown is-note' : ''}`} aria-live="polite">
          {finished ? praise : note ?? ' '}
        </p>
      )}
    </>
  )
}
