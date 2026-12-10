import { useCallback, useEffect, useRef, useState } from 'react'
import { dailyId, type DailySpec } from '../../engine/daily'
import type { Puzzle } from '../../engine/puzzle'
import { keepPastDaily } from './dailyMaker'
import { makeDay } from './makeDay'

/**
 * Opens a day's puzzle from the calendar: at once if it is already on the
 * device, otherwise after making it from its seed. One at a time; leaving
 * stops it.
 */
export function useDayPicker(onOpen: (id: string) => void) {
  const [making, setMaking] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const job = useRef<ReturnType<typeof makeDay> | null>(null)

  useEffect(
    () => () => {
      const j = job.current
      job.current = null
      j?.cancel()
    },
    [],
  )

  const pick = useCallback(
    (date: string, spec: DailySpec, puzzle?: Puzzle) => {
      if (puzzle) return onOpen(puzzle.id)
      if (job.current) return
      const id = dailyId(date, spec.difficulty)
      setMaking(id)
      setFailed(null)
      const j = makeDay(date, spec)
      job.current = j
      void j.done.then((p) => {
        if (job.current !== j) return
        job.current = null
        setMaking(null)
        if (!p) return setFailed(id)
        keepPastDaily(p)
        onOpen(p.id)
      })
    },
    [onOpen],
  )

  return { pick, making, failed }
}
