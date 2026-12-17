import type { Status } from '../../progress'
import { ProgressBar } from '../game/ProgressBar'
import { CheckIcon } from '../components/icons'

/** With `bar` (lines drawn and the loop's length) an unfinished puzzle shows how far along it is. */
export function StatusChip({ status, bar }: { status: Status; bar?: { lines: number; total: number } }) {
  if (status === 'solved')
    return (
      <span className="chip solved">
        <CheckIcon /> Solved
      </span>
    )
  if (status === 'progress' && bar) return <ProgressBar lines={bar.lines} total={bar.total} />
  if (status === 'progress') return <span className="chip progress">In progress</span>
  return <span className="chip">New</span>
}
