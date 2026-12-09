import { LockIcon, UnlockIcon } from '../components/icons'
import { Pill } from './Pill'

interface Props {
  locked: boolean
  onClick: () => void
  /** Icon only, when the line is full. */
  compact?: boolean
}

/** Locks the marks on the board, or unlocks them. */
export function LockPill({ locked, onClick, compact }: Props) {
  const label = locked ? 'Unlock' : 'Lock'
  return <Pill label={label} icon={locked ? <LockIcon /> : <UnlockIcon />} text={compact ? null : label} onClick={onClick} />
}
