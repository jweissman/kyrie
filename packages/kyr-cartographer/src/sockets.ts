import { Ground } from './ground';
import type { Box, Point, Side } from './plan-types';

// At the middle of an opening, facing out. A passage cuts into each wall by its seat. A rail
// goes that far into each post. Distances are in the units of the two parts being joined.
export interface Socket { at: Point; side: Side; wide: number; seat?: number }

export class Sockets {
  static edge([x, y, w, h]: Box, side: Side, wide: number, seat = 0): Socket {
    const at: Point = [x + w * (1 + Ground.dx[side]) / 2, y + h * (1 + Ground.dy[side]) / 2];
    return { at, side, wide, seat };
  }
  // The second part is still in its own frame. Bring its opening up to the first, leaving a given gap.
  static join(a: Socket, b: Socket, gap: number): { by: Point; span: Box } {
    const at: Point = [a.at[0] + Ground.dx[a.side] * gap, a.at[1] + Ground.dy[a.side] * gap];
    const by: Point = [at[0] - b.at[0], at[1] - b.at[1]];
    if (!by.every(Number.isFinite)) { throw new Error('A joint needs two finite positions'); }
    return { by, span: this.between(a, { ...b, at }) };
  }
  // Both ends already stand. Measure the piece between them, including its two seats.
  static between(a: Socket, b: Socket): Box {
    const { side, wide, seat = 0, at: [x, y] } = a, { at: [u, v], seat: end = 0 } = b;
    if (Ground.back(side) !== b.side || wide !== b.wide || !(wide > 0) || !Number.isFinite(wide)) {
      throw new Error('The sockets must face each other and have the same width');
    }
    const dx = Ground.dx[side], dy = Ground.dy[side], gap = (u - x) * dx + (v - y) * dy;
    const length = gap + seat + end;
    if (Math.abs(side % 2 ? x - u : y - v) > 1e-8 || gap < 0 || Math.min(seat, end) < 0 || !(length > 0)
      || !Number.isFinite(length)) { throw new Error('The sockets must lie on one straight run'); }
    const left = x - dx * seat, top = y - dy * seat;
    return dx ? [dx > 0 ? left : u - end, y - wide / 2, length, wide]
      : [x - wide / 2, dy > 0 ? top : v - end, wide, length];
  }
}
