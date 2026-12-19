/**
 * Bending a drawn shape, point by point: what puts a jersey number on a rounded chest. SVG can only stretch, skew and
 * turn a shape as a whole, so a path is rewritten through a warp instead. Straight edges are cut into short pieces
 * first, or a long bar would stay straight; a curve's control points move with it (close enough on shapes this small).
 */

/** A point's new place. */
export type Warp = (x: number, y: number) => readonly [number, number];

/** `d` rewritten through `warp`. Reads the absolute commands a drawn digit uses: M, L, H, V, Q, C and Z. */
export function warpPath(d: string, warp: Warp, step = 3): string {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  const out: string[] = [];
  let i = 0;
  let cmd = '';
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  const num = () => Number(tokens[i++]);
  const at = (px: number, py: number) =>
    warp(px, py)
      .map((v) => +v.toFixed(2))
      .join(' ');
  const line = (nx: number, ny: number) => {
    const pieces = Math.max(1, Math.ceil(Math.hypot(nx - x, ny - y) / step));
    for (let k = 1; k <= pieces; k++) out.push('L' + at(x + ((nx - x) * k) / pieces, y + ((ny - y) * k) / pieces));
    x = nx;
    y = ny;
  };
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++];
    switch (cmd) {
      case 'M':
        x = startX = num();
        y = startY = num();
        out.push('M' + at(x, y));
        cmd = 'L';
        break;
      case 'L': {
        const nx = num();
        line(nx, num());
        break;
      }
      case 'H':
        line(num(), y);
        break;
      case 'V':
        line(x, num());
        break;
      case 'Q': {
        const [qx, qy, nx, ny] = [num(), num(), num(), num()];
        out.push('Q' + at(qx, qy) + ' ' + at(nx, ny));
        x = nx;
        y = ny;
        break;
      }
      case 'C': {
        const [ax, ay, bx, by, nx, ny] = [num(), num(), num(), num(), num(), num()];
        out.push('C' + at(ax, ay) + ' ' + at(bx, by) + ' ' + at(nx, ny));
        x = nx;
        y = ny;
        break;
      }
      case 'Z':
        // The closing edge bends like any other.
        if (x !== startX || y !== startY) line(startX, startY);
        out.push('Z');
        break;
      default:
        throw new Error(`warpPath reads no "${cmd}"`);
    }
  }
  return out.join('');
}
