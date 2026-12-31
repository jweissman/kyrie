import { Chance } from '../chance';
import type { GreatTree, Place, Wood } from './tree-grown';
import { TreeLimbs } from './tree-limbs';

// The foot of a great tree, which is there whether its boughs are seen or not: the trunk, with the beginnings of its
// great limbs, that go faint as they leave it; and what holds it up, coming down out of the trunk on every side like the
// walls of a church, going off over the ground, forking, and down under it.
export class TreeRoots implements Wood {
  readonly at: Place[] = [];
  readonly from: number[] = [];
  readonly thick: Float32Array;
  readonly along: Float32Array;
  readonly solid: Float32Array;
  // How many of them, from the first, are trunk and limb and not root.
  readonly foot: number;
  // Past where each root has gone under, the way that the paving is pushed up along it.
  readonly heaved: (readonly Place[])[] = [];
  private readonly chance: Chance;
  private readonly wide: number[] = [];
  private readonly far: number[] = [];
  private constructor(readonly tree: GreatTree) {
    const { trunk } = tree, half = trunk / 2;
    this.chance = new Chance(`tree ${tree.key}`);
    TreeLimbs.of(tree, this.chance, (at, from) => this.put(at, from, 0));
    this.foot = this.at.length;
    for (let i = 0; i < this.foot; i++) { this.wide[i] = i < 5 ? half * (0.78 - 0.03 * i) : 1.15 + 0.95 * Math.exp(-(this.far[i]! - 2.6) / 2.2); }
    const { chance } = this, many = 13, first = chance.of('first root');
    for (let i = 0; i < many; i++) {
      const turn = (i + first + 0.6 * (chance.of(`root ${i}`) - 0.5)) / many * 2 * Math.PI, wide = trunk * (0.075 + 0.05 * chance.of(`wide ${i}`));
      const [c, s] = [Math.cos(turn), Math.sin(turn)], near = half * 0.42;
      let from = this.put([c * near, s * near, 2.5], -1, wide * 0.7);
      for (const [out, high, much] of [[0.62, 1.75, 0.95], [0.82, 1.05, 1.05], [1, 0.62, 1]] as const) {
        from = this.put([c * half * out, s * half * out, high], from, wide * much);
      }
      this.creep(`${i}`, from, { turn, wide, long: trunk * (0.9 + 0.9 * chance.of(`root long ${i}`)) });
    }
    this.thick = Float32Array.from(this.wide); this.along = Float32Array.from(this.far);
    this.solid = Float32Array.from(this.far, (far, i) => i >= this.foot ? 1 : Math.min(1, Math.max(0, (6 - far) / 2)));
  }
  private static readonly made = new Map<string, TreeRoots>();
  static of(tree: GreatTree): TreeRoots {
    const name = JSON.stringify(tree), had = this.made.get(name) ?? new TreeRoots(tree);
    this.made.set(name, had);
    return had;
  }
  private put(at: Place, from: number, wide: number): number {
    const last = this.at[from];
    this.far.push(last ? this.far[from]! + Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]) : 0);
    this.at.push(at); this.from.push(from); this.wide.push(wide);
    return this.at.length - 1;
  }
  // Along the ground from where it comes down, winding, lower as it goes until it is under it, and in two now and again.
  private creep(name: string, from: number, { turn, wide, long }: { turn: number; wide: number; long: number }): void {
    const { chance } = this, step = 0.4, n = Math.ceil(long / step), first = this.at[from]![2], out: Place[] = [];
    let [last, way, fork] = [from, turn, 0.22 + 0.2 * chance.of(`fork ${name}`)], [x, y] = this.at[from]!;
    const on = (k: number, much: number): void => {
      way += (chance.of(`way ${name} ${Math.floor(k / 3)}`) - 0.5) * much + (turn - way) * 0.07;
      x += Math.cos(way) * step; y += Math.sin(way) * step;
    };
    for (let k = 1; k <= n; k++) {
      const t = k / n, own = wide * (1 - 0.62 * t);
      on(k, 0.34);
      const lies = own * (0.45 - 1.5 * t ** 1.7 + 0.12 * Math.sin(k * 0.6 + chance.of(`rise ${name}`) * 6) * (1 - t));
      last = this.put([x, y, Math.max(first * (1 - t * 3), lies)], last, own);
      if (t > fork && t < 0.75 && own > 0.2 && name.length < 7) {
        const side = chance.of(`side ${name} ${k}`) < 0.5 ? -1 : 1;
        this.creep(`${name}.${k}`, last, { turn: way + side * (0.5 + 0.4 * chance.of(`off ${name} ${k}`)), wide: own * 0.75, long: (long - k * step) * 0.85 });
        fork += 0.24 + 0.2 * chance.of(`next ${name} ${k}`);
      }
      if (t > 0.72) { out.push([x, y, own]); }
    }
    for (let k = 1; k * step < 1.2 + wide * 2.4; k++) { on(n + k, 0.7); out.push([x, y, wide * 0.38]); }
    this.heaved.push(out);
  }
}
