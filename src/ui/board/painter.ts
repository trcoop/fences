/** What a press-and-drag in shading mode does to cells (see engine/shadeStroke). */
export interface CellPainter {
  /** A press on a cell: it takes its next shade, and a stroke starts. */
  start(cell: number): void
  /** The drag reached these cells: they take the stroke's shade. */
  extend(cells: number[]): void
  /** A pinch or a cancelled touch took over: undo the stroke. */
  cancel(): void
}
