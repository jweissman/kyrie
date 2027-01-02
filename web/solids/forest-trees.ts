import { ForestGround } from '../../src/topology/road/forest-ground';
import { ForestPlan, type Trunk } from '../../src/topology/road/forest-plan';
import { ForestLie } from './forest-lie';
import type { Line, U, V } from './solid-types';
import type { Solids } from './solids';

// The trees of the forest road: their trunks; their roots, which lie over the ground as it goes up and down, and over
// the sunk road like steps; and their boughs. From above a trunk is lost toward its top and no bough is drawn, so that
// nothing of a wood is over whoever walks in it but its shade; from one's own eyes all of it is there.
export class ForestTrees {
  // How thick a trunk is at its foot and higher up, as so much of how thick it is, and how high, as so much of it all.
  private static readonly lines: Readonly<Record<Trunk[3], Line>> = {
    beech: [[1.4, 0], [1.1, 0.06], [1, 0.16], [0.88, 0.4], [0.7, 0.62], [0.4, 0.82], [0.08, 1]],
    oak: [[1.35, 0], [1.1, 0.1], [1, 0.25], [0.95, 0.6], [0.6, 0.85], [0.1, 1]],
    pine: [[1.35, 0], [1.1, 0.04], [0.95, 0.12], [0.8, 0.5], [0.5, 0.8], [0.06, 1]],
    thorn: [[1.15, 0], [1, 0.3], [0.8, 0.7], [0.2, 1]] };
  static readonly high: Readonly<Record<Trunk[3], number>> = { beech: 10.5, oak: 5, pine: 15, thorn: 2.9 };
  // How far its boughs go out.
  private static readonly reach: Readonly<Record<Trunk[3], number>> = { beech: 3.5, oak: 2.6, pine: 1.7, thorn: 1.1 };
  constructor(private readonly of: Solids) {}
  put(): void {
    const { great } = ForestPlan;
    for (const tree of ForestPlan.trunks) {
      const old = great.includes(tree), near = ForestGround.clear(tree[0], tree[1]);
      this.trunk(tree, old);
      if (old) { this.roots(tree, 12, 4.6); } else if (near < 11) { this.roots(tree, 5, 1.25); }
      this.boughs(tree, old);
    }
  }
  private trunk([x, y, t, kind]: Trunk, old: boolean): void {
    const { of, of: { chance: r } } = this, tall = ForestTrees.high[kind] * r.of(0.9, 1.12), fine = kind === 'beech';
    of.turned([x, y, ForestLie.one.high(x, y) - 0.35], ForestTrees.lines[kind].map(([out, up]): U => [out * t,
      up * tall]),
      'bark', { sides: old ? 18 : 9, shade: fine ? 1.35 : kind === 'pine' ? 1.1 : 0.9, aloft: 1,
        lean: [r.of(-0.05, 0.05), r.of(-0.05, 0.05)] });
  }
  // Each goes out from its foot, a little this way and that, and down into the ground at its end.
  private roots([x, y, t]: Trunk, many: number, long: number): void {
    const { of, of: { chance: r } } = this, first = r.of(0, 6.28);
    for (let i = 0; i < many; i++) {
      const way = first + (i + r.of(-0.25, 0.25)) / many * 2 * Math.PI, far = t + long * r.of(0.6, 1.15),
        bend = r.of(-0.3, 0.3);
      const thick = t * (long > 4 ? r.of(0.16, 0.3) : r.of(0.34, 0.5)), parts = long > 4 ? 6 : 4;
      const along = Array.from({ length: parts + 1 }, (_, k): V => {
        const go = k / parts, out = t * 0.7 + (far - t * 0.7) * go, turn = way + bend * go + 0.1 * Math.sin(go * 9 + i);
        const [a, b] = [x + Math.cos(turn) * out, y + Math.sin(turn) * out];
        return [a, b, ForestLie.one.high(a, b) + (k ? thick * (0.25 - 0.75 * go) : t * 0.5) - (k === parts ? 0.2 : 0)];
      });
      of.tube({ along, thick: along.map((_, k) => thick * (1 - 0.82 * k / parts)), sides: long > 4 ? 8 : 5,
        rings: long > 4 ? 4 : 2, stuff: 'bark', shade: 1 });
    }
  }
  // Each goes up and then out, bends on its way, and parts once.
  private boughs([x, y, t, kind]: Trunk, old: boolean): void {
    const { of, of: { chance: r } } = this, tall = ForestTrees.high[kind], foot = ForestLie.one.high(x, y) - 0.35;
    const first = r.of(0, 6.28), flat = kind === 'pine', [low, each] = kind === 'beech' ? [0.5, 0.09] : [0.68, 0.06];
    const look = { stuff: 'bark', shade: 1.1, aloft: 2, rings: 1, sides: old ? 6 : 4 } as const;
    for (let i = 0; i < (old ? 7 : flat ? 3 : 4); i++) {
      const way = first + i * 2.4 + r.of(-0.4, 0.4), from: V = [x, y, foot + tall * (low + each * (i % 4))];
      const out = ForestTrees.reach[kind] * r.of(0.8, 1.2) * (old ? 1.5 : 1), up = flat ? 0.1 : r.of(0.45, 0.8);
      const bend = r.of(0.15, 0.4) * (i % 2 ? 1 : -1), thick = t * r.of(0.24, 0.34);
      const at = ForestTrees.spot.bind(undefined, from, [way, out, up]);
      of.tube({ ...look, along: [at([0, 0, -0.1]), at([0.28, 0, 0.12]), at([0.62, bend * 0.6, 0.6]), at([1, bend,
        1.15])],
        thick: [thick, thick * 0.75, thick * 0.45, thick * 0.1] });
      if (flat) { continue; }
      of.tube({ ...look, along: [at([0.45, bend * 0.35, 0.33]), at([0.7, -bend * 0.7, 0.5]), at([0.95, -bend * 1.5,
        0.95])],
        thick: [thick * 0.5, thick * 0.3, thick * 0.08] });
    }
  }
  // So far out on a bough, turned aside from its way by so much, and so far up it.
  private static spot(this: void, [x, y, z]: V, [way, out, up]: V, [go, aside, rise]: V): V {
    return [x + Math.cos(way + aside) * out * go, y + Math.sin(way + aside) * out * go, z + out * up * rise];
  }
}
