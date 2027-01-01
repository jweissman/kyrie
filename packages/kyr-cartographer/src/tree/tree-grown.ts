import { Chance } from '../chance';
import type { Point } from '../plan-types';
import { Crown } from './crown';
import { TreeLimbs } from './tree-limbs';

// One very great tree, as a record tells it: where the middle of its trunk is, in squares; how far its trunk is
// through, and how far its crown goes across and down; and what makes it this tree and no other.
export interface GreatTree { key: string; at: Point; trunk: number; crown: Point }
export type Place = [x: number, y: number, z: number];
// Wood of any kind, from its beginning on: where it is, from the foot of the trunk, in squares, z up; which each piece
// grew out of, the first out of none; how thick it is there, from its middle; how far along the wood that is; and how
// solid, where it is not all so.
export interface Wood { tree: GreatTree; at: readonly Place[]; from: readonly number[]; thick: Float32Array;
  along: Float32Array; solid?: Float32Array }

// How shoots grow: from how far off light is seen, how near it must be come to, how long a step is, and how much one
// turns as it likes.
interface Growth { sees: number; takes: number; step: number; turns: number }

// The boughs of a great tree, grown and not drawn: every shoot goes toward the light that is nearest it, and forks
// where it is drawn two ways; light that has been come to is gone. So no rule is seen in it, and none of it is like
// another part. A bough is as thick as all that it carries.
export class TreeGrown implements Wood {
  private static readonly made = new Map<string, TreeGrown>();
  readonly at: Place[] = [];
  readonly from: number[] = [];
  readonly thick: Float32Array;
  readonly along: Float32Array;
  readonly tips: number[];
  private readonly toward: Place[] = [];
  private readonly chance: Chance;
  private limbs = 0;
  // What has grown in each small cube of the air, all of it; and only what has in the round in hand.
  private cells: (number[] | undefined)[] = [];
  private fresh: (number[] | undefined)[] = [];
  private constructor(readonly tree: GreatTree) {
    this.chance = new Chance(`tree ${tree.key}`);
    TreeLimbs.of(tree, this.chance, (at, from, toward) => this.put(at, from, toward));
    this.limbs = this.at.length;
    // First the great boughs, out to all of the crown; then what they carry; then twigs all about those.
    this.grow(this.light(900, 'boughs'), { sees: 11, takes: 2.1, step: 0.62, turns: 0.34 });
    this.grow(this.light(5200, 'branches'), { sees: 4.2, takes: 0.95, step: 0.42, turns: 0.42 });
    this.grow(this.light(24000, 'twigs'), { sees: 1.7, takes: 0.42, step: 0.24, turns: 0.5 });
    this.eased();
    const n = this.at.length, all = new Float32Array(n), kids = new Uint8Array(n);
    this.thick = new Float32Array(n); this.along = new Float32Array(n);
    for (let i = n - 1; i > 0; i--) {
      if (!kids[i]) { all[i] = 1; }
      const from = this.from[i]!;
      all[from]! += all[i]!; kids[from] = 1;
    }
    const most = tree.trunk * 0.31, whole = all[0]!;
    for (let i = 0; i < n; i++) {
      this.thick[i] = 0.021 + (most - 0.021) * ((all[i]! - 1) / whole) ** 0.5;
      if (!i) { continue; }
      this.along[i] = this.along[this.from[i]!]! + this.far(this.at[i]!, this.at[this.from[i]!]!);
      // The great limbs are widest where they leave the trunk.
      if (i < this.limbs) {
        this.thick[i] = this.thick[i]! + (i < 5 ? 0 : 0.95 * Math.exp(-(this.along[i]! - 2.6) / 2.2));
      }
    }
    this.tips = Array.from({ length: n }, (_, i) => i).filter(i => !kids[i]);
  }
  static of(tree: GreatTree): TreeGrown {
    const name = JSON.stringify(tree), had = this.made.get(name) ?? new TreeGrown(tree);
    this.made.set(name, had);
    return had;
  }
  private far([a, b, c]: Place, [x, y, z]: Place): number { return Math.hypot(a - x, b - y, c - z); }
  private put(at: Place, from: number, toward: Place): number {
    this.at.push(at); this.from.push(from); this.toward.push(toward);
    return this.at.length - 1;
  }
  // Where there is light to be grown to: all through the crown, a dome with less of it in the middle, where it is
  // shaded.
  private light(many: number, name: string): Place[] {
    const { chance, tree: { crown: [wide, deep] } } = this, out: Place[] = [], edge = new Crown(this.tree);
    for (let i = 0; out.length < many; i++) {
      const [a, b, c] = [0, 1, 2].map(k => chance.of(`${name} ${i} ${k}`)) as Place;
      const far = Math.sqrt(a), turn = b * 2 * Math.PI, most = edge.reach(turn);
      if (chance.of(`${name} ${i} kept`) > 0.3 + 0.9 * far) { continue; }
      const top = 5 + 9 * Math.sqrt(1 - far * far), foot = 3 + 2.6 * (1 - far);
      out.push([far * most * wide / 2 * Math.cos(turn), far * most * deep / 2 * Math.sin(turn),
        foot + (top - foot) * c]);
    }
    return out;
  }
  private static readonly size = 2;
  // The cubes lie round again past so many each way: what is that far off is never the nearest.
  private static cell(i: number, j: number,
    k: number): number { return ((i & 127) << 12) | ((j & 127) << 5) | (k & 31); }
  private static keep(cells: (number[] | undefined)[], i: number, [x, y, z]: Place): number {
    const { size } = this, cell = this.cell(Math.floor(x / size), Math.floor(y / size), Math.floor(z / size));
    (cells[cell] ??= []).push(i);
    return cell;
  }
  private static empty(): (number[] | undefined)[] { return new Array<number[] | undefined>(1 << 19).fill(undefined); }
  // The nearest of some of the wood to a place, as far as it is seen from there; the first of two that are as near. A
  // cube that is all farther off than some wood in the place's own is passed over, and nothing in it looked at.
  private nearest([x, y, z]: Place, sees: number, cells: readonly (number[] | undefined)[]): number {
    const { size } = TreeGrown, { at } = this;
    const i0 = Math.floor((x - sees) / size), i1 = Math.floor((x + sees) / size), j0 = Math.floor((y - sees) / size),
      j1 = Math.floor((y + sees) / size), k0 = Math.floor((z - sees) / size), k1 = Math.floor((z + sees) / size);
    let best = -1, least = sees * sees, known = least;
    const own = cells[TreeGrown.cell(Math.floor(x / size), Math.floor(y / size), Math.floor(z / size))];
    for (let n = 0; own && n < own.length; n++) { known = Math.min(known, TreeGrown.off(at[own[n]!]!, x, y, z)); }
    for (let i = i0; i <= i1; i++) {
      const a = TreeGrown.gap(x, i);
      for (let j = j0; j <= j1; j++) {
        const b = a + TreeGrown.gap(y, j);
        if (b > known) { continue; }
        for (let k = k0; k <= k1; k++) {
          if (b + TreeGrown.gap(z, k) > known) { continue; }
          const there = cells[TreeGrown.cell(i, j, k)];
          for (let n = 0; there && n < there.length; n++) {
            const far = TreeGrown.off(at[there[n]!]!, x, y, z);
            if (far < least) { least = far; best = there[n]!; known = Math.min(known, far); }
          }
        }
      }
    }
    return best;
  }
  private static off(p: Place, x: number, y: number, z: number): number {
    return (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2;
  }
  // How far off the nearest side of a cube is, one way, times itself.
  private static gap(x: number, i: number): number {
    const low = i * this.size, off = x < low ? low - x : Math.max(0, x - low - this.size);
    return off * off;
  }
  private grow(light: Place[], { sees, takes, step, turns }: Growth): void {
    this.cells = TreeGrown.empty(); this.fresh = TreeGrown.empty();
    for (let i = 5; i < this.at.length; i++) { TreeGrown.keep(this.cells, i, this.at[i]!); }
    // Each light keeps what is nearest it, and looks again only among what has grown since.
    const near = light.map(at => this.nearest(at, sees, this.cells)), left = light.map((_, i) => i);
    for (let round = 0; round < 160 && left.length; round++) {
      const pulled = new Map<number, Place>(), since = this.at.length;
      for (const i of left) {
        const to = near[i]!;
        if (to < 0) { continue; }
        const [x, y, z] = light[i]!, [a, b, c] = this.at[to]!, far = Math.hypot(x - a, y - b, z - c) || 1;
        // It does not turn back on itself, whatever light is behind it.
        const was = this.toward[to]!;
        if ((x - a) * was[0] + (y - b) * was[1] + (z - c) * was[2] < -0.05 * far) { continue; }
        const sum = pulled.get(to) ?? [0, 0, 0];
        pulled.set(to, [sum[0] + (x - a) / far, sum[1] + (y - b) / far, sum[2] + (z - c) / far]);
      }
      if (!pulled.size) { return; }
      for (const [i, pull] of pulled) { this.shoot(i, pull, [step, turns]); }
      const grown = this.at.slice(since).map((at, i) => TreeGrown.keep(this.fresh, since + i, at));
      let kept = 0;
      for (const i of left) {
        const at = light[i]!, had = near[i]!;
        const now = this.nearest(at, had < 0 ? sees : this.far(at, this.at[had]!), this.fresh);
        if (now >= 0) { near[i] = now; }
        if (near[i]! < 0 || this.far(at, this.at[near[i]!]!) > takes) { left[kept++] = i; }
      }
      left.length = kept;
      for (const cell of grown) { this.fresh[cell] = undefined; }
    }
  }
  // One step on, the way it is drawn, the way it was going, out from the middle, and a little as it likes.
  private shoot(from: number, pull: Place, [step, turns]: readonly [number, number]): void {
    const { chance, at, toward } = this, [x, y, z] = at[from]!, was = toward[from]!, n = at.length;
    const long = Math.hypot(...pull) || 1, own = [0, 1, 2].map(k => chance.at(n, k, 77) - 0.5) as Place;
    const wide = Math.hypot(x, y) || 1, edge = Math.min(1, 2 * wide / this.tree.crown[0]) ** 2;
    // The nearer the edge, the more it turns outward and up.
    const out: Place = [x / wide * (0.35 + 0.6 * edge), y / wide * (0.35 + 0.6 * edge), 0.05 + 0.25 * edge];
    const way = [0, 1, 2].map(k =>
      pull[k as 0]! / long + was[k as 0]! * 0.8 + out[k as 0]! + own[k as 0]! * 2 * turns) as Place;
    const far = Math.hypot(...way) || 1, to = way.map(v => v / far) as Place;
    this.put([x + to[0] * step, y + to[1] * step, z + to[2] * step], from, to);
  }
  // Every bend drawn a little straighter than it grew, but for the foot of the trunk.
  private eased(): void {
    const { at, from } = this, kid = new Int32Array(at.length).fill(-1);
    for (let i = 1; i < at.length; i++) { kid[from[i]!] = kid[from[i]!]! < 0 ? i : kid[from[i]!]!; }
    for (let times = 0; times < 2; times++) {
      for (let i = 6; i < at.length; i++) {
        const next = kid[i]!, last = at[from[i]!]!;
        if (next < 0) { continue; }
        at[i] = [0, 1, 2].map(k => at[i]![k as 0]! * 0.5 + (last[k as 0]! + at[next]![k as 0]!) * 0.25) as Place;
      }
    }
  }
}
