import type { Shade } from '../../engine/shading'

/** What a press-and-drag in shading mode does to cells (see engine/shadeStroke). */
export interface CellPainter {
  /** A tap or a completed hold on a cell: it takes its next shade, returned, and a stroke starts. */
  start(cell: number): Shade | null
  /** The drag reached these cells: they take the stroke's shade. */
  extend(cells: number[]): void
  /** A pinch or a cancelled touch took over: undo the stroke. */
  cancel(): void
}
