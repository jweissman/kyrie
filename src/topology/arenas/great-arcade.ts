import type { Point, StructureThing } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { ArenaWing } from './arena-wings';

type Goods = readonly (readonly [kind: StructureThing, w?: number, h?: number])[];

// The one way out of the hall, and the first place under the sky: a road under arch after arch, each open to a court
// on either hand, with a round forecourt half way and the gate across its end. From there the tree is seen through them
// all.
export class GreatArcade {
  private static readonly size: Point = [64, 95];
  // The middle of the road; how far off it each row of piers stands, and the middle of each court.
  private static readonly mid = 32;
  private static readonly off = 7;
  private static readonly court = 22.5;
  private static readonly round = { at: 39.5, far: 14 };
  private static readonly arch = { wide: 1.5, foot: 1.9, rise: 1.05, over: 0.5 };
  // Down each side of the road, from the hall to the forecourt and from that to the gate.
  private static readonly rows = [1.4, 51.6].map(from => [0, 1, 2, 3, 4, 5].map(i => from + i * 5.2));
  // mouth: the middle of the wall that it is behind, told in the frame of what it is built on to.
  static south([x, y]: Point, room: string): ArenaWing {
    const { box } = ArenaDraft, d = new ArenaDraft('arcade', this.size), { mid } = this;
    d.room('arcade', [[2, 0], [62, 0], [62, 80], [38, 80], [38, 92], [26, 92], [26, 80], [2, 80]], { sky: true });
    for (const [id, left] of [['west_tower', 11.5], ['east_tower', 40.5]] as const) {
      d.room(id, box(left, 82, 12, 9), { finish: 'rough' });
    }
    this.over(d); this.ground(d); this.stands(d); this.found(d); this.planted(d); this.lights(d);
    this.birds(d);
    d.way('west_stair', ['arcade', 'west_tower'], box(23, 88, 3.5, 2)).way('east_stair', ['arcade', 'east_tower'],
      box(37.5, 88, 3.5, 2));
    const part = d.done({ kind: 'great-arcade', of: 'hall-of-the-tree', name: 'The long arcade', start: [mid, 4],
      asks: 'One long line with a pillar every few steps: whoever holds the middle of the road is seen from both ends.' },
    { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6, views: [{ at: [mid, 92], wide: 8 }],
      storeys: [{ floor: 0, up: 0 }, { floor: 1, up: 5 }] });
    return { part, at: [x - mid, y + 2], ways: [{ id: 'great_arch', name: 'the great arch', a: room, b: 'arcade',
      kind: 'passage', mouth: [box(x - 5, y - 0.8, 10, 3.6)] }] };
  }
  // The storey over the gate, all of it under the sky and with a wall to look over: the top of either tower, the walk
  // from the one to the other, and a stair down in each.
  private static over(d: ArenaDraft): void {
    const { mid } = this, [near, far] = [84.2, 88.8];
    d.room('gate_walk', [[11.5, 82], [23.5, 82], [23.5, near], [40.5, near], [40.5, 82], [52.5, 82], [52.5, 91],
      [40.5, 91], [40.5, far], [23.5, far], [23.5, 91], [11.5, 91]], { floor: 1, sky: true, wall: 0.7 });
    d.steps('west_steps', ['gate_walk', 'west_tower'], [16.5, 82.6, 4.4, 1.8], 2);
    d.steps('east_steps', ['gate_walk', 'east_tower'], [43.1, 82.6, 4.4, 1.8], 0);
    const there = { room: 'gate_walk' } as const;
    for (const x of [12, 51]) { d.thing('brazier', [x, 90], there); }
    d.thing('bench', [mid - 1.5, near], { ...there, size: [3, 1] }).thing('bell', [47, 88], there);
    d.thing('crate', [12, 82], there).thing('barrel', [13, 82], there);
  }
  // The carpet of the hall goes out under the arch, and is the road from there; and the old plain star is in the
  // forecourt.
  private static ground(d: ArenaDraft): void {
    const { box, round } = ArenaDraft, { mid, round: { at, far } } = this, middle: Point = [mid, at];
    this.courts(d);
    d.mark(box(mid - 5.6, 0, 11.2, 92), { lies: 'slabs' }).mark(round(middle, [far + 1.4, far + 1.4], 96),
      { lies: 'slabs' });
    for (const side of [-1, 1]) {
      for (const [out, wide] of [[2, 0.5], [5.5, 0.3]] as const) {
        for (const [from, to] of [[0, at - far], [at + far, 92]] as const) {
          d.mark([[mid + side * out, from], [mid + side * out, to]], { lies: 'inlay', tone: 1, line: true, wide,
            through: 0.3 });
        }
      }
    }
    d.mark(box(mid - 2, -7.1, 4, 11.1), { lies: 'carpet', tone: 0 });
    d.mark(round(middle, [11.2, 11.2], 64), { lies: 'inlay', tone: 2, through: 0.7 });
    d.star(middle, 9);
  }
  // Grass, and gravel about the forecourt and about the one great thing of each court, with a walk of it from that to
  // the road; and the bare earth of those who go straight across.
  private static courts(d: ArenaDraft): void {
    const { box, round } = ArenaDraft, { mid, round: { at, far }, court } = this;
    for (const left of [2, 41.5]) { d.mark(box(left, 0, 20.5, 80), { lies: 'grass' }); }
    d.mark(round([mid, at], [far + 2.5, far + 2.5], 64), { lies: 'path' });
    for (const side of [-1, 1]) {
      const x = mid + side * court, edge = mid + side * 10.2;
      d.mark(round([x, at], [5.3, 5.3], 48), { lies: 'path' });
      d.mark(box(Math.min(x, edge), at - 1.3, court - 10.2, 2.6), { lies: 'path' });
      for (const way of [-1, 1]) {
        const to = at + way * 34;
        // Along the court from its middle to either end, and from the arches to that.
        d.mark([[x, at + way * 5], [x - side * 0.8, at + way * 13], [x + side * 0.6, at + way * 23], [x - side, to],
          [edge, to + way * 1.5]], { lies: 'earth', line: true, wide: 1.1 });
        d.mark([[edge, at + way * 20.5], [x - side * 6, at + way * 13], [x - side * 2, at + way * 4.5]],
          { lies: 'earth', line: true, wide: 0.9 });
      }
    }
  }
  // Two rows of piers, and a ring of them about the forecourt; an arch from each to the next, and one over the road.
  private static stands(d: ArenaDraft): void {
    const { mid, off, arch, rows, round: { at, far } } = this, { on } = ArenaDraft;
    for (const side of [-1, 1]) {
      const x = mid + side * off;
      for (const row of rows) {
        this.piers(d, row.map(y => [x, y]));
        for (const [i, y] of row.slice(1).entries()) { d.span([x, row[i]!], [x, y], arch); }
      }
      const ring = [-60, -30, 0, 30, 60].map((turn): Point => {
        const [a, b] = on([0, at], far, turn * Math.PI / 180);
        return [mid + side * a, b];
      });
      this.piers(d, ring.slice(1, 4));
      for (const [i, p] of ring.slice(1).entries()) { d.span(ring[i]!, p, arch); }
    }
    for (const y of rows.flat()) { d.span([mid - off, y], [mid + off, y], { ...arch, wide: 1.1, rise: 1.5 }); }
    // The hall's own, in the thickness of its wall; and the walk over the gate, from tower to tower.
    d.span([mid - 6, -1], [mid + 6, -1], { ...arch, wide: 1.9, rise: 1.5, over: 0.6 });
    d.span([mid - 7.2, 86.5], [mid + 7.2, 86.5], { wide: 5, foot: 1.9, rise: 1.2, over: 1.9, parapet: 0.7, lit: true });
  }
  private static piers(d: ArenaDraft, at: readonly Point[]): void {
    d.pier(...at.map(([x, y]) => ArenaDraft.cut([x - 0.75, y - 0.75, 1.5, 1.5], 0.25)));
  }
  // One thing under each arch of the rows, that it is told from every other by.
  private static readonly goods: Readonly<Record<'west' | 'east', Goods>> = {
    west: [['bench', 1, 2], ['statue'], ['urn'], ['logs', 1, 2], ['font'],
      ['trough', 1, 2], ['bell'], ['tomb', 1, 2], ['skep'], ['bench', 1, 2]],
    east: [['well', 1.4, 1.4], ['barrel'], ['sundial'], ['statue'], ['sacks'],
      ['obelisk'], ['lectern'], ['rock'], ['handcart', 1, 2], ['hay', 1, 2]] };
  private static found(d: ArenaDraft): void {
    const { mid, rows, goods } = this, bays = rows.flatMap(row => row.slice(1).map(y => y - 2.6));
    for (const [i, y] of bays.entries()) {
      const [[a, aw = 1, ah = 1], [b, bw = 1, bh = 1]] = [goods.west[i]!, goods.east[i]!];
      d.thing(a, [mid - 8.6 - aw, y - ah / 2], { size: [aw, ah] });
      d.thing(b, [mid + 8.6, y - bh / 2], { size: [bw, bh] });
    }
  }
  // An old tree in the middle of the one court and a pool in that of the other; blossom at the corners, cypresses down
  // the walls, and clipped bushes along the gravel.
  private static planted(d: ArenaDraft): void {
    const { mid, court, round: { at } } = this;
    d.pool('court_pool', [mid + court, at], 8);
    d.thing('oldtree', [mid - court - 4, at - 4], { size: [8, 8] });
    for (const side of [-1, 1]) {
      const x = mid + side * court;
      for (const y of [6, 73]) { d.thing('blossom', [x + side - 2.5, y - 2.5], { size: [5, 5] }); }
      for (const y of [13, 20, 27, 52, 59, 66]) {
        d.thing('cypress', [mid + side * 28 - 1.5, y - 1.5], { size: [3, 3] });
      }
      for (const way of [-1, 1]) {
        d.thing('hedge', [mid + side * 17 - 0.7, at + way * 4.6 - 0.7], { size: [1.4, 1.4] });
        d.thing('flowers', [x - 4, at + way * 9 - 0.5], { size: [3, 1] });
      }
    }
  }
  // Doves asleep on the star, and where else they come down: the grass of either court, at either end of it.
  private static birds(d: ArenaDraft): void {
    const { mid, round: { at } } = this;
    d.roost([mid, at], 5, 9);
    for (const side of [-1, 1]) {
      for (const way of [-1, 1]) { d.roost([mid + side * 13.5, at + way * 20], 2.2); }
    }
  }
  private static lights(d: ArenaDraft): void {
    const { mid, rows, round: { at } } = this;
    d.gate([mid, 92], 1, { wide: 8, id: 'great_gate' });
    d.gate([11.5, 86.5], 2, { wide: 2, room: 'west_tower', id: 'porters_way' });
    for (const y of rows.flatMap(row => [row[0]!, row[2]!, row[4]!])) {
      for (const x of [mid - 6, mid + 5]) { d.thing('brazier', [x, y - 0.5]); }
    }
    for (const turn of [0, 180]) {
      const [x, y] = ArenaDraft.on([mid, at], 11.9, turn * Math.PI / 180);
      d.thing('brazier', [x - 0.5, y - 0.5]);
    }
    for (const x of [mid - 5.4, mid + 4.4]) { d.thing('brazier', [x, 90]); }
    for (const x of [13, 50]) { d.thing('hearth', [x, 82], { room: x < mid ? 'west_tower' : 'east_tower' }); }
  }
}
