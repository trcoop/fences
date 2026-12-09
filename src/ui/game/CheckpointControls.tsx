import { CheckIcon, FlagIcon, UndoToIcon } from '../components/icons'
import { Pill } from './Pill'

interface Props {
  /** Open checkpoints. */
  level: number
  onCheckpoint: () => void
  onRevert: () => void
  onKeep: () => void
  /** Icon only, when the line is full. */
  compact?: boolean
}

/**
 * Checkpoint, and once one is open, Revert and Keep beside it, all in the
 * colour of the newest level (the colour its marks are drawn in).
 */
export function CheckpointControls({ level, onCheckpoint, onRevert, onKeep, compact }: Props) {
  if (level === 0) return <Pill label="Checkpoint" icon={<FlagIcon />} text={compact ? null : 'Checkpoint'} onClick={onCheckpoint} />
  return (
    <>
      <Pill label={`New checkpoint (${level} open)`} text={<b className="pill-level">{level}</b>} icon={<FlagIcon />} level={level} onClick={onCheckpoint} />
      <Pill label="Revert" icon={<UndoToIcon />} level={level} onClick={onRevert} />
      <Pill label="Keep" icon={<CheckIcon />} level={level} onClick={onKeep} />
    </>
  )
}
