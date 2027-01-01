import type { Box, Point, Side } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';
import { HallOfTheTree } from './hall-of-the-tree';

// One great floor under the hall of the tree, where a run is fought (DR-730, OR-14349): a nave between rows of short
// pillars, an aisle about it, wide mouths in every wall that foes pour out of, and a few small rooms to be caught in.
// It hangs by the stair that is in sight of the crystals.
export class TheUndercroft {
  static readonly kind = 'the-undercroft';
  private static readonly size: Point = [116, 88];
  // The floor itself; and the corner of its stair, whose foot is at the head of the nave.
  private static readonly floor: Box = [13, 14, 90, 60];
  private static readonly foot: Point = [33, 43];
  // The rows of pillars, across and down.
  private static readonly rows = { x: [22, 34, 46, 58, 70, 82, 94], y: [23, 35, 53, 65] } as const;
  private static readonly mouths: readonly (readonly [at: Point, side: Side])[] = [[[28, 14], 3], [[88, 14], 3],
    [[28, 74], 1], [[88, 74], 1], [[13, 29], 2], [[13, 59], 2], [[103, 29], 0], [[103, 59], 0]];
  // The roots of the tree overhead, come down through the roof below where it stands: the great one, and
  // lesser about it.
  private static readonly roots: readonly (readonly [at: Point, trunk: number])[] = [[[92.5, 44], 5.5], [[88, 29], 2.6],
    [[88, 59], 2.8], [[76, 45], 1.8]];
  static of(key: string): Arena {
    const d = new ArenaDraft(key, this.size), { box, cut } = ArenaDraft, { at, side } = HallOfTheTree.near;
    const [x, y] = this.foot, down: Box = [x, y, at[2], at[3]];
    d.room('undercroft', box(...this.floor));
    d.room('head_of_the_stair', box(x - 4, y - 2, 11, 6), { floor: 1 });
    for (const px of this.rows.x) {
      for (const py of this.rows.y) {
        if (this.roots.some(([[x, y], wide]) => Math.hypot(px - x, py - y) < wide + 4.5)) { continue; }
        d.pier(cut([px - 1.1, py - 1.1, 2.2, 2.2], 0.6));
      }
    }
    for (const [to, out] of this.mouths) { d.mouth(to, out, 6); }
    d.steps('up', ['head_of_the_stair', 'undercroft'], down, side);
    this.ground(d); this.rooms(d); this.stands(d);
    return { ...d.done({ kind: this.kind, name: 'Under the hall', start: [x + 7, y + 1],
      asks: 'One great floor of pillars, and a way in on every side: keep moving, and never with a wall behind you.' },
    { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6, foot: 1.6, trees: this.roots.map(([at, trunk], i) => ({ key: `root ${i} ${key}`, at, trunk, crown: [0, 0] })) }), from: [x - at[0], y - at[1]] };
  }
  private static ground(d: ArenaDraft): void {
    const { box } = ArenaDraft, [l, t, w, h] = this.floor;
    d.mark(box(l, t, w, h), { lies: 'setts' }).mark(box(22, 35, 72, 18), { lies: 'slabs' });
    for (const y of [35, 53]) { d.mark([[22, y], [94, y]], { lies: 'inlay', tone: 1, line: true, wide: 2.6, through: 0.3 }); }
    for (let x = 58; x < 92; x += 12) {
      d.mark([[x + 2, 44], [x + 6, 39], [x + 10, 44], [x + 6, 49]], { lies: 'inlay', tone: x % 24 ? 1 : 2, through: 0.5 });
    }
  }
  // Two on either long side, between the mouths, each with one broad way in.
  private static rooms(d: ArenaDraft): void {
    const { box } = ArenaDraft;
    for (const [id, was, x, y] of [['casks', 'store', 41, 4], ['bones', 'tomb', 63, 4], ['old_guardroom', 'guard', 41, 76],
      ['woodstore', 'store', 63, 76]] as const) {
      d.room(id, box(x, y, 12, 8), { was });
      d.way(`${id}_way`, [id, 'undercroft'], box(x + 4, y < 14 ? 11.5 : 73.5, 4, 3));
    }
  }
  private static stands(d: ArenaDraft): void {
    for (const x of [39, 75]) { for (const y of [28, 58]) { d.thing('greatfire', [x, y], { size: [2, 2] }); } }
    for (const [x, y] of [[13, 43], [101, 36], [101, 53], [57, 14], [57, 73]] as const) { d.thing('brazier', [x, y]); }
    for (const x of [51, 63, 75]) { for (const y of [36, 51]) { d.thing('brazier', [x, y]); } }
    for (const x of [41, 42, 43, 50, 51, 52]) { d.thing('barrel', [x, 4], { room: 'casks' }); }
    for (const x of [64, 68, 72]) { d.thing('tomb', [x, 5], { size: [2, 1], room: 'bones' }); }
    d.thing('table', [45, 80], { size: [4, 2], room: 'old_guardroom' });
    d.thing('stool', [44, 80], { room: 'old_guardroom' }).thing('stool', [49, 81], { room: 'old_guardroom' });
    for (const x of [63, 65, 71]) { d.thing('logs', [x, 82], { size: [2, 1], room: 'woodstore' }); }
    for (const [x, y] of [[43, 11], [65, 11], [43, 76], [65, 76]] as const) {
      d.thing('lantern', [x - 1, y], { room: y < 14 ? x < 60 ? 'casks' : 'bones' : x < 60 ? 'old_guardroom' : 'woodstore' });
    }
  }
}
