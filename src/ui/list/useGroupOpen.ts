import { useState } from 'react'
import { groupOpen, setGroupOpen } from '../../shelf'

/** A list group's open state, remembered once the player opens or closes it. */
export function useGroupOpen(id: string, fallback: boolean) {
  const [open, setOpen] = useState(() => groupOpen(id, fallback))
  const toggle = () => {
    setGroupOpen(id, !open)
    setOpen(!open)
  }
  return [open, toggle] as const
}
