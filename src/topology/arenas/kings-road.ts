import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';

// The first paces beyond the great gate (DR-689, OR-14146): a causeway with a low wall on either hand, out to a round
// where the king's riders take up his letters, and the city far below that. The road goes on down from there, and has
// a bar across it until there is somewhere that it comes to.
export class KingsRoad {
  static readonly kind = 'the-kings-road';
  private static readonly size: Point = [56, 46];
  // The line down the middle of it; and the middle of the round, and how far that goes.
  private static readonly mid = 28;
  private static readonly round = { at: 29, far: 10 };
  static of(key: string): Arena {
    const { box, on } = ArenaDraft, { mid, round: { at, far } } = this, d = new ArenaDraft(key, this.size), half = 4.5;
    // Where the causeway comes to the round, as a part of a whole turn from east.
    const open = Math.asin(half / far), n = 48;
    const about = Array.from({ length: n + 1 }, (_, i) =>
      ArenaDraft.near(on([mid, at], far, -Math.PI / 2 + open + (2 * Math.PI - 2 * open) * i / n)));
    d.room('road', [[mid - 16, 3], [mid + 16, 3], [mid + 16, 9], [mid + half, 9], ...about, [mid - half, 9],
      [mid - 16, 9]], { sky: true, wall: 0.7 });
    // The front of the gatehouse, either side of the way through it, and the walk over that.
    d.pier(box(mid - 16, 3, 12, 6), box(mid + 4, 3, 12, 6));
    d.span([mid - 6, 6], [mid + 6, 6], { wide: 5, foot: 1.9, rise: 1.2, over: 1.9, parapet: 0.7, lit: true, ends: 3 });
    d.gate([mid, 3], 3, { wide: 8, id: 'great_gate' }).gate([mid - far, at], 2, { wide: 4, id: 'city_road' });
    this.ground(d); this.stands(d);
    return d.done({ kind: this.kind, name: 'The king\'s road', start: [mid, 12],
      asks: 'One way out along a causeway, a low wall on either hand, and nobody at the end of it but the night.' },
    { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6, foot: 2.4, views: [{ at: [mid, at + far], wide: 5 }] });
  }
  private static ground(d: ArenaDraft): void {
    const { box, round } = ArenaDraft, { mid, round: { at, far } } = this;
    d.mark(box(mid - 4, 3, 8, at - far + 4), { lies: 'slabs' }).mark(round([mid, at], [far, far], 64), { lies: 'setts' });
    for (const side of [-1, 1]) {
      d.mark([[mid + side * 2, 3], [mid + side * 2, at - 6.3]], { lies: 'inlay', tone: 1, line: true, wide: 0.5,
        through: 0.3 });
    }
    d.rings([mid, at], 0.35, [[6.5, 0.5, 1], [3, 0.3, 1]]);
  }
  private static stands(d: ArenaDraft): void {
    const { mid, round: { at } } = this;
    for (const side of [-1, 1]) {
      d.thing('brazier', [mid + side * 3.3 - 0.5, 10]);
      d.thing('brazier', [mid + side * 7 - 0.5, at - 4]);
    }
    d.thing('obelisk', [mid - 0.5, at - 0.5]);
    // What a rider and a horse want while they wait.
    d.thing('trough', [mid + 7.4, at + 1], { size: [1, 2] }).thing('hay', [mid + 6, at + 4.6], { size: [2, 1] });
    d.thing('bench', [mid - 7, at + 4.6], { size: [2, 1], facing: 3 }).thing('lantern', [mid - 8.4, at + 3]);
  }
}
