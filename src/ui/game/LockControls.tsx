import type { LockState } from '../../engine/history'
import { LockBackIcon, LockMoreIcon, UnlockIcon } from '../components/icons'
import { Pill } from './Pill'

interface Props {
  state: LockState
  /** Anything on the board to lock. */
  canLock: boolean
  onLock: () => void
  onUnlock: () => void
  onBack: () => void
}

/**
 * Lock current state, always there once there is something to lock (off only
 * while the board is at the lock); Unlock all while there is a lock; Back to
 * lock once the board has moved from it. With a lock they are icons only: a
 * padlock with a plus, an open padlock, a padlock with a back arrow. On a line
 * too full even for icons, Lock goes first, then Unlock all.
 */
export function LockControls({ state, canLock, onLock, onUnlock, onBack }: Props) {
  if (state === 'none') return canLock ? <Pill label="Lock current state" text="Lock" icon={<LockMoreIcon />} onClick={onLock} /> : null
  return (
    <>
      <Pill label="Lock current state" icon={<LockMoreIcon />} text={null} onClick={onLock} disabled={state === 'at'} drop={1} />
      <Pill label="Unlock all" icon={<UnlockIcon />} text={null} onClick={onUnlock} drop={2} />
      {state === 'past' && <Pill label="Back to lock" icon={<LockBackIcon />} text={null} onClick={onBack} />}
    </>
  )
}
