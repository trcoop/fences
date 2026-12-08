import type { ReactNode } from 'react'

interface Props {
  variant: 'primary' | 'ghost' | 'danger'
  onClick: () => void
  children: ReactNode
  type?: 'button' | 'submit'
  disabled?: boolean
}

export function Button({ variant, onClick, children, type = 'button', disabled }: Props) {
  return (
    <button type={type} className={`btn ${variant}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}
