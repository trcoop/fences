import type { ReactNode } from 'react'

export function ToolButton(props: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button className="tool" onClick={props.onClick} disabled={props.disabled} aria-label={props.label}>
      {props.children}
      <span>{props.label}</span>
    </button>
  )
}
