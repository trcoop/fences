import { LockIcon } from '../components/icons'
import { Pill } from './Pill'

/** Lock it in (after a correct check) or Back to lock. */
export function LockPill({ kind, onClick }: { kind: 'lock' | 'back'; onClick: () => void }) {
  return kind === 'lock' ? (
    <Pill label="Lock it in" icon={<LockIcon />} onClick={onClick} primary />
  ) : (
    <Pill label="Back to lock" icon={<LockIcon />} onClick={onClick} />
  )
}
