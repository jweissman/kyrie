import { grove } from './grove-measures';
import type { Leafage } from './leafage';
import type { U, V } from './solid-types';
import type { Solids } from './solids';

// The greatest tree of the grove: a trunk as wide as a room, standing on roots that one walks between, and higher than
// the highest terrace. Of its crown there are leaves where a bough comes down near the eye, and past those only masses
// of them, each one picture. by: how far it is moved from its own place, for more than one of it.
export class GroveTree {
  private static readonly boughs: readonly (readonly V[])[] = [
    [[5.3, 18.8, 6.2], [7, 19.4, 8.6], [8.3, 19.8, 9.5], [9.4, 20, 9.4]], [[4.6, 19, 5.8], [2.8, 20, 8],
      [1, 20.8, 8.8], [-0.6, 21.4, 8.5]],
    [[5.5, 18.4, 6.8], [7, 17.6, 9], [8.2, 17, 10], [9, 16.7, 10.1]], [[4.4, 18.5, 6.4], [1.8, 17.9, 8.6],
      [-0.4, 17.6, 9.2], [-2, 17.4, 9]]];
  private readonly boughs: readonly (readonly V[])[];
  private readonly tree: U;
  private readonly by: U;
  constructor(private readonly of: Solids, private readonly leaves: Leafage, by: U = [0, 0]) {
    this.by = [by[0], by[1]];
    this.boughs = GroveTree.boughs.map(along => along.map(([x, y, z]) => [x + by[0], y + by[1], z] as const));
    this.tree = [grove.tree[0] + by[0], grove.tree[1] + by[1]];
  }
  put(): void { this.trunk(); this.roots(); this.crown(); this.hanging(); }
  private trunk(): void {
    const { of, tree: [x, y] } = this;
    of.tube({ along: [[x - 0.1, y + 0.1, -0.5], [x, y, 0.8], [x + 0.12, y - 0.05, 2.6], [x - 0.02, y, 4.6],
      [x + 0.15, y, 7],
      [x + 0.3, y - 0.1, 10.4]], thick: [1.9, 1.45, 1.2, 1.12, 0.95, 0.5], sides: 44, lobes: [0.07, 7], stuff: 'bark' });
    for (const along of this.boughs) {
      of.tube({ along, thick: [0.62, 0.42, 0.25, 0.08], sides: 12, lobes: [0.05, 3], stuff: 'bark' });
    }
  }
  private roots(): void {
    const { of, of: { chance: r }, tree } = this;
    for (const [i, turn] of [0.1, 0.72, 1.35, 1.95, 2.5, 5.8].entries()) {
      const far = r.of(2.5, 3.3), side = i % 2 ? 0.22 : -0.2, way = GroveTree.way.bind(undefined, tree);
      of.tube({ along: [[...way(turn, 0.9), 1.5], [...way(turn, 1.6), 0.55], [...way(turn + side, far * 0.72), 0.16],
        [...way(turn + side * 1.6, far), -0.25]], thick: [0.6, 0.42, 0.25, 0.09], sides: 12, lobes: [0.08, 3], stuff: 'bark' });
    }
  }
  private static way(this: void, [x, y]: U, turn: number, out: number): U {
    return [x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.9];
  }
  // Masses, the dark ones further in and up, and the light ones at the rim of it where the sun is.
  private crown(): void {
    const { leaves, leaves: { chance: r }, by: [bx, by] } = this, { crown } = grove;
    for (let i = 0; i < 260; i++) {
      const turn = r.next() * 2 * Math.PI, out = Math.sqrt(r.next());
      const [x, y] = [0.9 + Math.cos(turn) * out * 6.6, 17.6 + Math.sin(turn) * out * 4.4];
      leaves.put({ kind: r.next() < 0.5 ? 'mass' : 'ragged',
        at: [x + bx, y + by, crown + 4.4 * (1 - out * out) * r.next() + r.of(0, 1.2)],
        size: r.of(0.9, 1.5), turn: r.of(0, 6.28), hue: 0.25 + 0.45 * out + r.of(-0.15, 0.15), free: 0.8 + 0.9 * out,
          shade: 0.55 + 0.5 * out });
    }
  }
  // Leaves about the end of each bough, and what comes down from it, leaf by leaf.
  private hanging(): void {
    const { leaves, leaves: { chance: r } } = this;
    for (const along of this.boughs) {
      const [from, to] = [along.at(-2)!, along.at(-1)!];
      for (let i = 0; i < 56; i++) {
        const t = r.of(0, 1.15), mass = i < 14, down = mass ? r.of(-0.7, 0.1) : 1.7 * r.next() ** 1.8 - 0.3;
        const at = [0, 1, 2].map(n => from[n]! + (to[n]! - from[n]!) * t) as unknown as V;
        leaves.put({ kind: mass || i % 6 === 0 ? 'ragged' : 'spray', at: [at[0] + r.of(-0.7, 0.7), at[1] + r.of(-0.4, 0.7), at[2] - down],
          size: mass ? r.of(0.6, 0.95) : r.of(0.26, 0.44), turn: mass ? r.of(0, 6.28) : r.of(-0.6, 0.6),
            hue: r.of(0.42, 0.85),
          free: mass ? 1.5 : 2 + Math.max(0, down) * 0.6, shade: r.of(0.75, 1.1) });
      }
    }
  }
}
