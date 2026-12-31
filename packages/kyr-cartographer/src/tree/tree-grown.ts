import { Chance } from '../chance';
import type { Point } from '../plan-types';

// One very great tree, as a record tells it: where the middle of its trunk is, in squares; how far its trunk is
// through, and how far its crown goes across and down; and what makes it this tree and no other.
export interface GreatTree { key: string; at: Point; trunk: number; crown: Point }
export type Place = [x: number, y: number, z: number];
// Wood of any kind, from its beginning on: where it is, from the foot of the trunk, in squares, z up; which each piece
// grew out of, the first out of none; how thick it is there, from its middle; and how far along the wood that is.
export interface Wood { tree: GreatTree; at: readonly Place[]; from: readonly number[]; thick: Float32Array; along: Float32Array }

// The boughs of a great tree, grown and not drawn: every shoot goes toward the light that is nearest it, and forks where
// it is drawn two ways; light that has been come to is gone. So no rule is seen in it, and none of it is like another
// part. A bough is as thick as all that it carries.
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
  private cells = new Map<number, number[]>();
  private constructor(readonly tree: GreatTree) {
    this.chance = new Chance(`tree ${tree.key}`);
    this.trunk();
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
      if (i < this.limbs) { this.thick[i] = this.thick[i]! + (i < 5 ? 0 : 0.95 * Math.exp(-(this.along[i]! - 2.6) / 2.2)); }
    }
    this.tips = Array.from({ length: n }, (_, i) => i).filter(i => !kids[i]);
  }
  static of(tree: GreatTree): TreeGrown {
    const name = JSON.stringify(tree), had = this.made.get(name) ?? new TreeGrown(tree);
    this.made.set(name, had);
    return had;
  }
  private far([a, b, c]: Place, [x, y, z]: Place): number { return Math.hypot(a - x, b - y, c - z); }
  // How far out the crown goes toward a side, of one: it is deeper here and shallower there.
  private reach(turn: number): number {
    const { chance } = this, wave = (n: number): number => Math.sin(n * turn + chance.of(`wave ${n}`) * 6.283);
    return 0.89 + 0.035 * wave(2) + 0.04 * wave(3) + 0.045 * wave(5) + 0.035 * wave(9);
  }
  private put(at: Place, from: number, toward: Place): number {
    this.at.push(at); this.from.push(from); this.toward.push(toward);
    return this.at.length - 1;
  }
  // The trunk to where it parts, and the great limbs as far as they go before they fork, no two of a length.
  private trunk(): void {
    const { chance, tree: { trunk } } = this;
    let top = this.put([0, 0, 0], -1, [0, 0, 1]);
    for (let z = 0.6; z < 3; z += 0.6) { top = this.put([0, 0, z], top, [0, 0, 1]); }
    const first = chance.of('first');
    // Six go out low and wide, and four climb over them.
    for (let n = 0; n < 10; n++) {
      const high = n >= 6, i = high ? n - 6 + 0.5 : n, many = high ? 4 : 6;
      const turn = (i + first + 0.55 * (chance.of(`turn ${i}`) - 0.5)) / many * 2 * Math.PI, long = 5 + 5 * chance.of(`long ${i}`);
      const lift = (high ? 0.75 : 0.12) + 0.3 * chance.of(`lift ${i}`), bend = (chance.of(`bend ${i}`) - 0.5) * 0.12;
      let last = top, [x, y, z] = [0, 0, 2.6 + 0.5 * chance.of(`off ${i}`)];
      for (let k = 0; k * 0.6 < long + trunk / 4; k++) {
        const t = turn + bend * k + 0.16 * Math.sin(k * 0.7 + i * 2);
        const way: Place = [Math.cos(t), Math.sin(t) * 0.92, lift * (high && k > 7 ? 0.25 : 1)];
        x += way[0] * 0.6; y += way[1] * 0.6; z += way[2] * 0.6;
        last = this.put([x, y, z], last, way);
      }
    }
    this.limbs = this.at.length;
  }
  // Where there is light to be grown to: all through the crown, a dome with less of it in the middle, where it is shaded.
  private light(many: number, name: string): Place[] {
    const { chance, tree: { crown: [wide, deep] } } = this, out: Place[] = [];
    for (let i = 0; out.length < many; i++) {
      const [a, b, c] = [0, 1, 2].map(k => chance.of(`${name} ${i} ${k}`)) as Place;
      const far = Math.sqrt(a), turn = b * 2 * Math.PI, most = this.reach(turn);
      if (far < 0.2 || chance.of(`${name} ${i} kept`) > 0.3 + 0.9 * far) { continue; }
      const top = 5 + 9 * Math.sqrt(1 - far * far), foot = 3 + 2.6 * (1 - far);
      out.push([far * most * wide / 2 * Math.cos(turn), far * most * deep / 2 * Math.sin(turn), foot + (top - foot) * c]);
    }
    return out;
  }
  private static readonly size = 2;
  private static cell(x: number, y: number, z: number): number {
    const { size } = this;
    return ((Math.floor(x / size) + 512) * 1024 + Math.floor(y / size) + 512) * 64 + Math.floor(z / size) + 8;
  }
  private keep(i: number): void {
    const [x, y, z] = this.at[i]!, cell = TreeGrown.cell(x, y, z), there = this.cells.get(cell);
    if (there) { there.push(i); } else { this.cells.set(cell, [i]); }
  }
  // The nearest of the wood to a place, as far as it is seen from there.
  private nearest([x, y, z]: Place, sees: number, since: number): number {
    const { size } = TreeGrown, n = Math.ceil(sees / size);
    let [best, least] = [-1, sees * sees];
    for (let i = -n; i <= n; i++) {
      for (let j = -n; j <= n; j++) {
        for (let k = -n; k <= n; k++) {
          for (const at of this.cells.get(TreeGrown.cell(x + i * size, y + j * size, z + k * size)) ?? []) {
            if (at < since) { continue; }
            const [a, b, c] = this.at[at]!, far = (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2;
            if (far < least) { least = far; best = at; }
          }
        }
      }
    }
    return best;
  }
  private grow(light: Place[], { sees, takes, step, turns }: { sees: number; takes: number; step: number; turns: number }): void {
    this.cells = new Map();
    for (let i = 5; i < this.at.length; i++) { this.keep(i); }
    // Each light keeps what is nearest it, and looks again only among what has grown since.
    const near = light.map(at => this.nearest(at, sees, 0)), left = light.map((_, i) => i);
    for (let round = 0; round < 160 && left.length; round++) {
      const pulled = new Map<number, Place>(), since = this.at.length;
      for (const i of left) {
        const to = near[i]!;
        if (to < 0) { continue; }
        const [x, y, z] = light[i]!, [a, b, c] = this.at[to]!, far = Math.hypot(x - a, y - b, z - c) || 1;
        const sum = pulled.get(to) ?? [0, 0, 0];
        pulled.set(to, [sum[0] + (x - a) / far, sum[1] + (y - b) / far, sum[2] + (z - c) / far]);
      }
      if (!pulled.size) { return; }
      for (const [i, pull] of pulled) { this.shoot(i, pull, [step, turns]); }
      let kept = 0;
      for (const i of left) {
        const at = light[i]!, had = near[i]!, now = this.nearest(at, had < 0 ? sees : this.far(at, this.at[had]!), since);
        if (now >= 0) { near[i] = now; }
        if (near[i]! < 0 || this.far(at, this.at[near[i]!]!) > takes) { left[kept++] = i; }
      }
      left.length = kept;
    }
  }
  // One step on, the way it is drawn, the way it was going, out from the middle, and a little as it likes.
  private shoot(from: number, pull: Place, [step, turns]: readonly [number, number]): void {
    const { chance, at, toward } = this, [x, y, z] = at[from]!, was = toward[from]!, n = at.length;
    const long = Math.hypot(...pull) || 1, own = [0, 1, 2].map(k => chance.at(n, k, 77) - 0.5) as Place;
    const wide = Math.hypot(x, y) || 1, out: Place = [x / wide, y / wide, 0.1];
    const way = [0, 1, 2].map(k => pull[k as 0]! / long + was[k as 0]! * 0.8 + out[k as 0]! * 0.4 + own[k as 0]! * 2 * turns) as Place;
    const far = Math.hypot(...way) || 1, to = way.map(v => v / far) as Place;
    this.keep(this.put([x + to[0] * step, y + to[1] * step, z + to[2] * step], from, to));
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
