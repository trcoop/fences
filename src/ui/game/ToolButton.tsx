import type { ReactNode } from 'react'

export function ToolButton(props: { label: string; onClick: () => void; disabled?: boolean; pressed?: boolean; fineOnly?: boolean; children: ReactNode }) {
  return (
    <button className={props.fineOnly ? 'tool tool-fine' : 'tool'} onClick={props.onClick} disabled={props.disabled} aria-label={props.label} aria-pressed={props.pressed}>
      {props.children}
      <span>{props.label}</span>
    </button>
  )
}
