import type { ReactNode } from 'react'
import { Button } from './Button'
import { Sheet } from './Sheet'

interface Props {
  title: string
  children: ReactNode
  confirm: string
  cancel?: string
  onConfirm: () => void
  onCancel: () => void
}

/** Asks before something that can't be undone. */
export function ConfirmSheet({ title, children, confirm, cancel = 'Keep', onConfirm, onCancel }: Props) {
  return (
    <Sheet
      label={title}
      onClose={onCancel}
      actions={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {cancel}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirm}
          </Button>
        </>
      }
    >
      <h2>{title}</h2>
      <p>{children}</p>
    </Sheet>
  )
}
