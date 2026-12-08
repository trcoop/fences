import { useMemo, useRef } from 'react'
import { pieceColors } from '../../engine/pieceColors'
import type { Mark } from '../../engine/puzzle'
import { PIECE_COLORS } from './markGroups'

/** Colour per edge for separate line pieces, steady between moves; undefined when off. */
export function usePieceColors(w: number, h: number, marks: Mark[], on: boolean): number[] | undefined {
  const previous = useRef<number[] | undefined>(undefined)
  return useMemo(() => {
    previous.current = on ? pieceColors(w, h, marks, PIECE_COLORS, previous.current) : undefined
    return previous.current
  }, [w, h, marks, on])
}
