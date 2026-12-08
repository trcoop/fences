import { levelClass } from '../board/markGroups'
import { BulbIcon, CheckCircleIcon, FlagIcon, RestartIcon } from '../components/icons'
import { ToolButton } from './ToolButton'

interface Props {
  canEdit: boolean
  canRestart: boolean
  hintOn: boolean
  hintsLeft: number
  checksLeft: number
  /** Open checkpoints. */
  level: number
  onHint: () => void
  onCheck: () => void
  onMark: () => void
  onRestart: () => void
}

export function ActionRow(props: Props) {
  return (
    <>
      <ToolButton label="Hint" onClick={props.onHint} disabled={!props.canEdit} pressed={props.hintOn} left={props.hintsLeft}>
        <BulbIcon />
      </ToolButton>
      <ToolButton label="Check" onClick={props.onCheck} disabled={!props.canEdit || props.checksLeft === 0} left={props.checksLeft}>
        <CheckCircleIcon />
      </ToolButton>
      <ToolButton label="Mark ▾" onClick={props.onMark} disabled={!props.canEdit}>
        <FlagIcon />
        {props.level > 0 && <b className={`tool-left tool-level ${levelClass(props.level)}`}>{props.level}</b>}
      </ToolButton>
      <ToolButton label="Restart" onClick={props.onRestart} disabled={!props.canRestart}>
        <RestartIcon />
      </ToolButton>
    </>
  )
}
