import { EraseIcon, UndoToIcon } from '../components/icons'
import { Pill } from './Pill'

interface Props {
  any: boolean
  canRestore: boolean
  onClear: () => void
  onRestore: () => void
}

/**
 * The context line while shading: clear every shaded cell, then bring them
 * back with one tap (until a cell is painted again).
 */
export function ShadeClear({ any, canRestore, onClear, onRestore }: Props) {
  if (canRestore) return <Pill label="Bring back shading" text="Bring back" icon={<UndoToIcon />} onClick={onRestore} />
  if (any) return <Pill label="Clear shading" icon={<EraseIcon />} onClick={onClear} />
  return <span className="context-note">Tap or drag over cells: inside, outside, clear</span>
}
