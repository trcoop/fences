import { useEffect, useState } from 'react'
import { formatTime, type Timer } from '../../timer'

/** The running time in the header. Ticks by itself so the board doesn't re-render. */
export function Elapsed({ read }: { read: () => Timer }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(id)
  }, [])
  const t = read()
  // A game finished before timing existed has nothing to show.
  if (!t.tracked && !t.ms) return null
  return (
    <>
      <span className="sep">·</span>
      {formatTime(t.ms)}
    </>
  )
}
