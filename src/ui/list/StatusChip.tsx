import type { Status } from '../../progress'
import { CheckIcon } from '../components/icons'

export function StatusChip({ status }: { status: Status }) {
  if (status === 'solved')
    return (
      <span className="chip solved">
        <CheckIcon /> Solved
      </span>
    )
  if (status === 'progress') return <span className="chip progress">In progress</span>
  return <span className="chip">New</span>
}
