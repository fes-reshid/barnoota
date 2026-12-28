import { CELL_SIZE, PAD_SIZE } from '../data/glyphs';

const COLS = PAD_SIZE / CELL_SIZE;

/* Adds to `covered` every letter cell within `radius` of a brush segment. */
export function coverSegment(
  cells: readonly number[], covered: Set<number>,
  x0: number, y0: number, x1: number, y1: number, radius: number,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  for (const cell of cells) {
    if (covered.has(cell)) continue;
    const cx = ((cell % COLS) + 0.5) * CELL_SIZE;
    const cy = (Math.floor(cell / COLS) + 0.5) * CELL_SIZE;
    const t = len2 ? Math.max(0, Math.min(1, ((cx - x0) * dx + (cy - y0) * dy) / len2)) : 0;
    if (Math.hypot(cx - x0 - t * dx, cy - y0 - t * dy) <= radius) covered.add(cell);
  }
}
