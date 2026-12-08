import type { ReactNode } from 'react'

export function ToolButton(props: { label: string; onClick: () => void; disabled?: boolean; pressed?: boolean; fineOnly?: boolean; small?: boolean; left?: number; children: ReactNode }) {
  return (
    <button className={['tool', props.fineOnly && 'tool-fine', props.small && 'tool-small'].filter(Boolean).join(' ')} onClick={props.onClick} disabled={props.disabled} aria-label={props.left !== undefined && Number.isFinite(props.left) ? `${props.label}, ${props.left} left` : props.label} aria-pressed={props.pressed}>
      {props.children}
      <span>{props.label}</span>
      {props.left !== undefined && Number.isFinite(props.left) && <b className="tool-left">{props.left}</b>}
    </button>
  )
}
