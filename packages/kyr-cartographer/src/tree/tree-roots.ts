import { Chance } from '../chance';
import type { Point } from '../plan-types';
import { Limbs } from './limbs';
import type { GreatTree, Place, Wood } from './tree-grown';
import { TreeLimbs } from './tree-limbs';

// The end of a root as it goes on: the way it set out, the way it is going, and where it is.
interface Tip { name: string; turn: number; way: number; x: number; y: number }

// The foot of a great tree, which is there whether its boughs are seen or not: the trunk, with the beginnings of its
// great limbs, that go faint as they leave it; and what holds it up, coming down out of the trunk on every side like
// the walls of a church, going off over the ground, forking, and down under it.
export class TreeRoots implements Wood {
  // How far the trunk goes from its middle, by how far it is through.
  static readonly wide = 0.54;
  // How far a root goes at a time.
  private static readonly step = 0.4;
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
  private readonly wides: number[] = [];
  private readonly far: number[] = [];
  private constructor(readonly tree: GreatTree) {
    const { trunk } = tree, half = trunk / 2, size = TreeLimbs.size(tree);
    this.chance = new Chance(`tree ${tree.key}`);
    TreeLimbs.of(tree, this.chance, (at, from) => this.put(at, from, 0));
    this.foot = this.at.length;
    for (let i = 0; i < this.foot; i++) {
      this.wides[i] = i < 5 ? half * (0.78 - 0.03 * i)
        : size * (1.15 + 0.95 * Math.exp(-(this.far[i]! - 2.6) / (2.2 * size)));
    }
    const { chance } = this, many = 13, first = chance.of('first root');
    for (let i = 0; i < many; i++) {
      const turn = (i + first + 0.6 * (chance.of(`root ${i}`) - 0.5)) / many * 2 * Math.PI;
      const wide = trunk * (0.075 + 0.05 * chance.of(`wide ${i}`));
      const [c, s] = [Math.cos(turn), Math.sin(turn)], near = half * 0.42;
      let from = this.put([c * near, s * near, 2.5], -1, wide * 0.7);
      for (const [out, high, much] of [[0.62, 1.75, 0.95], [0.82, 1.05, 1.05], [1, 0.62, 1]] as const) {
        from = this.put([c * half * out, s * half * out, high], from, wide * much);
      }
      this.creep(`${i}`, from, { turn, wide, long: trunk * (0.9 + 0.9 * chance.of(`root long ${i}`)) });
    }
    this.thick = Float32Array.from(this.wides); this.along = Float32Array.from(this.far);
    this.solid = Float32Array.from(this.far,
      (far, i) => i >= this.foot ? 1 : Math.min(1, Math.max(0, (2.6 + 3.4 * size - far) / (2 * size))));
  }
  private static readonly made = new Map<string, TreeRoots>();
  static of(tree: GreatTree): TreeRoots {
    const name = JSON.stringify(tree), had = this.made.get(name) ?? new TreeRoots(tree);
    this.made.set(name, had);
    return had;
  }
  // All of the foot of it as it is seen, on a small picture so many points to a square: which points of that are of it,
  // how wide it is, and the corner of it.
  seen(unit: number): { on: Uint8Array; wide: number; corner: Point } {
    const { at, from, thick, foot, tree: { at: [ox, oy], trunk } } = this;
    const [left, top] = [Math.floor(ox - 2 * trunk), Math.floor(oy - 2 * trunk)];
    const wide = Math.ceil(4 * trunk) * unit, on = new Uint8Array(wide * wide);
    for (const [n, [a, b, z]] of at.entries()) {
      // Of the limbs that are higher than the trunk nothing is told, since they go faint.
      if (n >= 5 && (n < foot || from[n] === -1)) { continue; }
      const r = (n < 5 ? trunk * TreeRoots.wide : Math.max(0, thick[n]! + Math.min(0, z))) * unit;
      if (r <= 0.1 * unit) { continue; }
      const [cx, cy] = [(ox + a - left) * unit, (oy + b - Math.max(0, z) * Limbs.lift - top) * unit];
      for (let j = Math.ceil(-r); j <= r; j++) {
        const half = Math.sqrt(Math.max(0, r * r - j * j)), row = Math.round(cy + j) * wide;
        if (row < 0 || row >= on.length) { continue; }
        on.fill(1, row + Math.max(0, Math.round(cx - half)), row + Math.min(wide, Math.round(cx + half) + 1));
      }
    }
    return { on, wide, corner: [left, top] };
  }
  private put(at: Place, from: number, wide: number): number {
    const last = this.at[from];
    this.far.push(last ? this.far[from]! + Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]) : 0);
    this.at.push(at); this.from.push(from); this.wides.push(wide);
    return this.at.length - 1;
  }
  // Along the ground from where it comes down, winding, lower as it goes until it is under it, and in two now and
  // again.
  private creep(name: string, from: number, { turn, wide, long }: { turn: number; wide: number; long: number }): void {
    const { chance } = this, step = TreeRoots.step, n = Math.ceil(long / step), out: Place[] = [];
    let [last, fork] = [from, 0.22 + 0.2 * chance.of(`fork ${name}`)];
    const [left, top, first] = this.at[from]!, tip: Tip = { name, turn, way: turn, x: left, y: top };
    for (let k = 1; k <= n; k++) {
      const t = k / n, own = wide * (1 - 0.62 * t);
      this.on(tip, k, 0.34);
      const { x, y, way } = tip;
      const lies = own * (0.45 - 1.5 * t ** 1.7 + 0.12 * Math.sin(k * 0.6 + chance.of(`rise ${name}`) * 6) * (1 - t));
      last = this.put([x, y, Math.max(first * (1 - t * 3), lies)], last, own);
      if (t > fork && t < 0.75 && own > 0.2 && name.length < 7) {
        const side = chance.of(`side ${name} ${k}`) < 0.5 ? -1 : 1;
        const off = side * (0.5 + 0.4 * chance.of(`off ${name} ${k}`));
        this.creep(`${name}.${k}`, last, { turn: way + off, wide: own * 0.75, long: (long - k * step) * 0.85 });
        fork += 0.24 + 0.2 * chance.of(`next ${name} ${k}`);
      }
      if (t > 0.72) { out.push([x, y, own]); }
    }
    for (let k = 1; k * step < 1.2 + wide * 2.4; k++) {
      this.on(tip, n + k, 0.7); out.push([tip.x, tip.y, wide * 0.38]);
    }
    this.heaved.push(out);
  }
  // A step farther, a little to one side or the other, and drawn back to the way it set out.
  private on(tip: Tip, k: number, much: number): void {
    const { name, turn, way } = tip, { chance } = this, { step } = TreeRoots;
    tip.way = way + ((chance.of(`way ${name} ${Math.floor(k / 3)}`) - 0.5) * much + (turn - way) * 0.07);
    tip.x += Math.cos(tip.way) * step; tip.y += Math.sin(tip.way) * step;
  }
}
