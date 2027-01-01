import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { ArenaWing } from './arena-wings';

// The one way out of the hall, and the first place under the sky: a road between two rows of arches, each open to a
// court, with a round forecourt half way and the gate across its end. From there the tree is seen through them all.
export class GreatArcade {
  private static readonly size: Point = [64, 72];
  // The middle of the road; how far off it each row of piers stands; and from one pier to the next.
  private static readonly mid = 32;
  private static readonly off = 7;
  private static readonly court = 22.5;
  private static readonly round = { at: 31.5, far: 14 };
  private static readonly arch = { wide: 1.5, foot: 1.9, rise: 1.05, over: 0.5 };
  // Down each side of the road, from the hall to the gate, and round the forecourt.
  private static readonly rows = [1.4, 7.4, 13.4, 19.4, 43.6, 49.6, 55.6] as const;
  // mouth: the middle of the wall that it is behind, told in the frame of what it is built on to.
  static south([x, y]: Point, room: string): ArenaWing {
    const { box } = ArenaDraft, d = new ArenaDraft('arcade', this.size), { mid } = this;
    d.room('arcade', [[2, 0], [62, 0], [62, 58], [38, 58], [38, 69], [26, 69], [26, 58], [2, 58]], { sky: true });
    for (const [id, left] of [['west_tower', 11.5], ['east_tower', 40.5]] as const) {
      d.room(id, box(left, 60, 12, 8), { finish: 'rough' });
    }
    this.ground(d); this.stands(d); this.found(d); this.lights(d);
    d.way('west_stair', ['arcade', 'west_tower'], box(23, 62, 3.5, 2)).way('east_stair', ['arcade', 'east_tower'],
      box(37.5, 62, 3.5, 2));
    const part = d.done({ kind: 'great-arcade', name: 'The long arcade', start: [mid, 4],
      asks: 'One long line with a pillar every few steps: whoever holds the middle of the road is seen from both ends.' },
    { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6 });
    return { part, at: [x - mid, y + 2], ways: [{ id: 'great_arch', name: 'the great arch', a: room, b: 'arcade',
      kind: 'passage', mouth: [box(x - 5, y - 0.8, 10, 3.6)] }] };
  }
  // The carpet of the hall goes out under the arch, and is the road from there; grass on either hand; and the old plain
  // star in the forecourt.
  private static ground(d: ArenaDraft): void {
    const { box, round } = ArenaDraft, { mid, round: { at, far } } = this, middle: Point = [mid, at];
    for (const left of [3.5, 43.5]) { d.mark(box(left, 1.5, 17, 55), { lies: 'grass', through: 0.02 }); }
    // A court has one great thing in it, come to along a path: the one an old tree, and the other a pool.
    for (const side of [-1, 1]) {
      const x = mid + side * this.court;
      d.mark(box(Math.min(x, mid), at - 1.5, this.court, 3), { lies: 'path', through: 0.62 });
      d.mark(round([x, at], [6.4, 6.4], 48), { lies: 'path', through: 0.62 });
    }
    d.mark(round([mid - this.court, at], [4.2, 4.2], 48), { lies: 'grass', tone: 1, through: 0.05 });
    d.pool('court_pool', [mid + this.court, at], 8);
    d.mark(round(middle, [far + 3.4, far + 3.4], 64), { lies: 'inlay', tone: 1, through: 0.5 });
    d.mark(box(mid - 5.6, 0, 11.2, 69), { lies: 'slabs' });
    d.mark(round(middle, [far + 2.6, far + 2.6], 64), { lies: 'slabs' });
    for (const side of [-1, 1]) {
      for (const [out, wide, tone] of [[2, 0.5, 1], [5.5, 0.3, 1]] as const) {
        for (const [from, to] of [[0, at - far], [at + far, 69]] as const) {
          d.mark([[mid + side * out, from], [mid + side * out, to]], { lies: 'inlay', tone, line: true, wide,
            through: 0.3 });
        }
      }
    }
    d.mark(box(mid - 2, -5.6, 4, 9.6), { lies: 'carpet', tone: 0 });
    d.mark(round(middle, [11.2, 11.2], 64), { lies: 'inlay', tone: 2, through: 0.7 });
    d.star(middle, 9);
  }
  // Two rows of piers, and a ring of them about the forecourt; an arch from each to the next along them, and over the
  // road at every other.
  private static stands(d: ArenaDraft): void {
    const { mid, off, arch, rows, round: { at, far } } = this, { cut, on } = ArenaDraft;
    const pier = ([x, y]: Point): void => { d.pier(cut([x - 0.75, y - 0.75, 1.5, 1.5], 0.25)); };
    for (const side of [-1, 1]) {
      const x = mid + side * off;
      for (const [i, y] of rows.entries()) {
        pier([x, y]);
        if (i && y - rows[i - 1]! < 7) { d.span([x, rows[i - 1]!], [x, y], arch); }
      }
      const ring = [-60, -30, 0, 30, 60].map((turn): Point => {
        const [a, b] = on([0, at], far, turn * Math.PI / 180);
        return [mid + side * a, b];
      });
      for (const p of ring.slice(1, 4)) { pier(p); }
      for (let i = 1; i < ring.length; i++) { d.span(ring[i - 1]!, ring[i]!, arch); }
    }
    for (const y of [7.4, 19.4, 43.6, 55.6]) {
      d.span([mid - off, y], [mid + off, y], { ...arch, rise: 1.5 });
    }
    // The hall's own, in the thickness of its wall; and the walk over the gate, from tower to tower.
    d.span([mid - 6, -1], [mid + 6, -1], { ...arch, wide: 1.9, rise: 1.5, over: 0.6 });
    d.span([mid - 7.2, 64.5], [mid + 7.2, 64.5], { wide: 5, foot: 1.9, rise: 1.1, over: 0.5, parapet: 0.7 });
  }
  // One thing in each arch, that it is told from the next by.
  private static found(d: ArenaDraft): void {
    const { mid } = this;
    const things = [['bench', 3.4, 1, 2], ['statue', 9.9], ['urn', 15.9], ['bench', 46, 1, 2], ['tomb', 51.6, 1, 2]] as const;
    for (const [kind, y, w = 1, h = 1] of things) { d.thing(kind, [mid - 9.6, y], { size: [w, h] }); }
    const east = [['well', 4, 1.4, 1.4], ['barrel', 9.9], ['sundial', 15.9], ['statue', 46.1], ['handcart', 51.4, 1, 2]] as const;
    for (const [kind, y, w = 1, h = 1] of east) { d.thing(kind, [mid + 8.6, y], { size: [w, h] }); }
    for (const [x, y] of [[5, 7], [5, 17], [5, 46], [5, 56], [59, 7], [59, 17], [59, 46], [59, 56]] as const) {
      d.thing('cypress', [x - 1.5, y - 1.5], { size: [3, 3] });
    }
    d.thing('oldtree', [mid - this.court - 4, this.round.at - 4], { size: [8, 8] });
    for (const x of [10, 47.5]) { for (const y of [3.2, 54.4]) { d.thing('hedge', [x, y], { size: [6, 1.2] }); } }
  }
  private static lights(d: ArenaDraft): void {
    d.gate([this.mid, 69], 1, { wide: 8 });
    const { mid } = this;
    for (const y of [2.6, 13.4, 49.6]) { for (const x of [mid - 5.4, mid + 4.4]) { d.thing('brazier', [x, y - 0.5]); } }
    for (const turn of [0, 180]) {
      const [x, y] = ArenaDraft.on([mid, this.round.at], 11.9, turn * Math.PI / 180);
      d.thing('brazier', [x - 0.5, y - 0.5]);
    }
    for (const x of [mid - 5.4, mid + 4.4]) { d.thing('brazier', [x, 66.5]); }
    for (const x of [13, 50]) { d.thing('hearth', [x, 60], { room: x < mid ? 'west_tower' : 'east_tower' }); }
  }
}
