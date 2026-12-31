import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';
import { Walling, type Recess } from './walling';

// A king's hall with nobody left in it: a broad floor under the light of its fires, and round it two ranks of pillars
// that break a line of sight every few steps. The aisles behind them run the whole way round, and the chapels off them are
// shallow, so that nothing is a dead end.
export class GreatHall {
  private static readonly size: Point = [124, 100];
  // The open floor, between the pillars of the inner rank.
  private static readonly open = [34, 30, 56, 40] as const;
  static of(key: string): Arena {
    const d = new ArenaDraft(key, this.size), { round, cut } = ArenaDraft, middle: Point = [62, 50];
    d.room('hall', this.walls());
    for (const [x, y] of this.ranks(this.open, 6, 4)) { d.pier(cut([x - 1.6, y - 1.6, 3.2, 3.2], 0.8)); }
    const outer = this.ranks([22, 19, 80, 62], 8, 6), down = d.chance.whole('fallen', 0, 3);
    // One of the outer rank has come down, well off the way to the high seat, and lies in two lengths along its rank.
    const [fx, fy] = outer.filter(([x, y]) => (y < 20 || y > 80) && (Math.floor(x) === 44 || Math.floor(x) === 79))[down]!;
    for (const [x, y] of outer) { if (x !== fx || y !== fy) { d.pier(round([x, y], [1.2, 1.2], 16)); } }
    const [bx, by] = [Math.floor(fx), Math.round(fy)];
    d.thing('fallen', [bx + 2, by - 1], { size: [3, 2] }).thing('fallen', [bx + 6, by], { size: [3, 2] });
    for (const [x, y] of [[0, 0], [1, -1], [0, 1], [5, -2], [7, 3]] as const) { d.thing('rubble', [bx + x, by + y]); }
    this.floor(d, middle);
    this.fires(d);
    this.kings(d);
    for (const x of [22, 48, 76, 102]) { d.gate([x, 88], 1); }
    for (const x of [22, 102]) { d.gate([x, 12], 3); }
    for (const y of [32, 68]) { d.gate([12, y], 2); d.gate([112, y], 0); }
    return d.done({ kind: 'great-hall', name: 'The hall of the last king', start: middle,
      asks: 'Two ranks of pillars about a broad floor: keep one between you and whoever shoots, and never stop going round.' },
    { theme: 'dusk', land: 'under', wall: 1.7, thick: 0.6, foot: 1.6 });
  }
  // Its corners taken off, chapels down both of its long sides, and the high end round.
  private static walls(): Point[] {
    const chapel = (at: number): Recess => ({ at, wide: 7, deep: 5, how: 'canted' });
    return new Walling(18, 12).to(106, 12, chapel(17), { at: 44, wide: 26, deep: 10, how: 'round' }, chapel(71))
      .to(112, 18).to(112, 82, chapel(32)).to(106, 88).to(18, 88, chapel(17), chapel(44), chapel(71)).to(12, 82)
      .to(12, 18, chapel(32)).shut();
  }
  // Points along the edge of a box, so many to a side across and down, its corners among them.
  private static ranks([x, y, w, h]: readonly [number, number, number, number], across: number, down: number): Point[] {
    const out: Point[] = [];
    for (let i = 0; i < across; i++) { for (const at of [y, y + h]) { out.push([x + w * i / (across - 1), at]); } }
    for (let j = 1; j < down - 1; j++) { for (const at of [x, x + w]) { out.push([at, y + h * j / (down - 1)]); } }
    return out;
  }
  private static floor(d: ArenaDraft, [x, y]: Point): void {
    const { box, round, cut } = ArenaDraft, [l, t, w, h] = this.open;
    // Small setts in the aisles and the chapels, plain flags between the ranks, and great slabs in the open middle.
    d.mark(box(0, 0, 124, 19), { lies: 'setts' }).mark(box(0, 81, 124, 19), { lies: 'setts' });
    d.mark(box(0, 19, 22, 62), { lies: 'setts' }).mark(box(102, 19, 22, 62), { lies: 'setts' });
    d.mark(box(l, t, w, h), { lies: 'slabs' });
    const band = (inset: number, wide: number, tone: number): void => {
      const [a, b, c, e] = [l + inset, t + inset, w - 2 * inset, h - 2 * inset];
      d.mark([...box(a, b, c, e), [a, b]], { lies: 'inlay', tone, line: true, wide, through: 0.35 });
    };
    band(0, 4.6, 1); band(-2.6, 0.3, 2); band(2.6, 0.3, 2); band(-11.5, 0.5, 1); band(-12.6, 0.2, 2);
    d.mark(cut([l + 5, t + 5, w - 10, h - 10], 6), { lies: 'inlay', tone: 2, through: 0.72 });
    for (const [far, wide, tone] of [[13.4, 0.9, 1], [12.4, 0.2, 2], [4.6, 0.5, 1]] as const) {
      const ring = round([x, y], [far, far], 64);
      d.mark([...ring, ring[0]!], { lies: 'inlay', tone, line: true, wide, through: 0.4 });
    }
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i / 8 * 2 * Math.PI, (i + 0.5) / 8 * 2 * Math.PI];
      const at = (r: number, turn: number): Point => [x + r * Math.cos(turn), y + r * Math.sin(turn)];
      d.mark([at(11.6, a), at(5.4, b), at(4.9, a), at(5.4, 2 * a - b)], { lies: 'inlay', tone: 1, through: 0.55 });
    }
    // The way from the doors at the foot of the hall to the high seat, broken by the open floor.
    d.mark(box(60, 9, 4, 18), { lies: 'carpet', tone: 0 }); d.mark(box(60, 73, 4, 14), { lies: 'carpet', tone: 0 });
  }
  private static fires(d: ArenaDraft): void {
    for (const [x, y] of [[38, 34], [83, 34], [38, 63], [83, 63]] as const) { d.thing('greatfire', [x, y], { size: [3, 3] }); }
    for (const [x, y] of [[16, 16], [106, 16], [16, 82], [106, 82]] as const) { d.thing('greatfire', [x, y], { size: [2, 2] }); }
    for (const x of [55, 68]) { d.thing('brazier', [x, 5]); }
  }
  // The high seat, and a king in each chapel, lying or standing.
  private static kings(d: ArenaDraft): void {
    d.thing('greatthrone', [60, 2], { size: [4, 3] });
    for (const x of [35, 89]) { d.thing('statue', [x - 1, 8]); d.thing('statue', [x, 8]); }
    for (const x of [35, 62, 89]) { d.thing('tomb', [x - 1, 91], { size: [2, 1] }); }
    d.thing('tomb', [8, 49], { size: [1, 2] }); d.thing('tomb', [115, 49], { size: [1, 2] });
  }
}
