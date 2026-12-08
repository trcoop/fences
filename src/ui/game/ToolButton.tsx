import type { ReactNode } from 'react'

export function ToolButton(props: { label: string; onClick: () => void; disabled?: boolean; pressed?: boolean; fineOnly?: boolean; left?: number; children: ReactNode }) {
  return (
    <button className={props.fineOnly ? 'tool tool-fine' : 'tool'} onClick={props.onClick} disabled={props.disabled} aria-label={props.left !== undefined && Number.isFinite(props.left) ? `${props.label}, ${props.left} left` : props.label} aria-pressed={props.pressed}>
      {props.children}
      <span>{props.label}</span>
      {props.left !== undefined && Number.isFinite(props.left) && <b className="tool-left">{props.left}</b>}
    </button>
  )
}
