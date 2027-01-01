import { Coarse } from './coarse';
import { Field } from './field';
import type { Sheet } from './sheet';

// How high the walls stand about those rooms that say it themselves: a walk over a court has a low one on either hand.
// Where such a room and another lie on either side of a wall, it is the other's. Sight, light and a bolt go by the
// same number, since it is asked of one place.
export class LowWalls {
  // Under this a wall is looked over, and shot over, by whoever stands at it; in squares.
  static readonly over = 1;
  private readonly rows: readonly { high: number; near: Coarse; far: Coarse }[];
  private constructor(sheet: Sheet, heights: readonly number[]) {
    const { plan: { rooms }, unit, wide, wall: { thick } } = sheet, reach = 4 * thick + 3;
    this.rows = heights.map(high => ({ high,
      near: new Coarse(LowWalls.about(sheet, rooms.filter(r => r.wall === high).map(r => r.outline), reach),
        unit / 4, wide),
      far: new Coarse(LowWalls.about(sheet, rooms.filter(r => (r.wall ?? Infinity) > high).map(r => r.outline), reach),
        unit / 4, wide) }));
  }
  static of(sheet: Sheet): LowWalls | undefined {
    const heights = [...new Set(sheet.plan.rooms.flatMap(r => r.wall ?? []))].sort((a, b) => b - a);
    return heights.length ? new LowWalls(sheet, heights) : undefined;
  }
  // How far each place is from any of some rooms, four to a square, no farther than is asked.
  private static about(sheet: Sheet, lines: readonly Sheet['plan']['rooms'][number]['outline'][], reach: number): Field {
    return lines.length ? sheet.coarse().with(...lines).field.far(reach)
      : new Field(sheet.from.across * 4, sheet.from.down * 4, reach);
  }
  // The row in hand: how high the walls stand at each point, in squares; and a number past any, where no room says it.
  read(y: number, out: Float32Array): Float32Array {
    out.fill(Infinity);
    for (const { high, near, far } of this.rows) {
      const a = near.read(y), b = far.read(y);
      for (let x = 0; x < out.length; x++) { if (a[x]! < b[x]!) { out[x] = high; } }
    }
    return out;
  }
}
