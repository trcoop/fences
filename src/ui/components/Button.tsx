import type { ReactNode } from 'react'

interface Props {
  variant: 'primary' | 'ghost'
  onClick: () => void
  children: ReactNode
}

export function Button({ variant, onClick, children }: Props) {
  return (
    <button className={`btn ${variant}`} onClick={onClick}>
      {children}
    </button>
  )
}
