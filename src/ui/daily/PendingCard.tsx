import { Thumb } from '../list/Thumb'

interface Props {
  size: number
  label: string
  note: string
}

/** A daily puzzle that isn't ready yet: an empty grid and what's happening. */
export function PendingCard({ size, label, note }: Props) {
  return (
    <div className="card-wrap">
      <div className="card is-pending" aria-label={`${label} ${size} × ${size}, ${note}`}>
        <Thumb p={{ id: 'pending', width: size, height: size, clues: [] }} marks={[]} />
        <span className="card-text">
          <strong>
            {size} × {size}
          </strong>
          <small>{label}</small>
        </span>
        <span className="chip">{note}</span>
      </div>
    </div>
  )
}
