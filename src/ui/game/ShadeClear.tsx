import { EraseIcon } from '../components/icons'
import { Pill } from './Pill'

interface Props {
  any: boolean
  onClear: () => void
}

/** The context line while shading: clear every shaded cell (Undo brings them back). */
export function ShadeClear({ any, onClear }: Props) {
  if (any) return <Pill label="Clear shading" icon={<EraseIcon />} onClick={onClear} />
  return <span className="context-note">Tap to shade · hold, drag to paint</span>
}
