import { Chance } from '../chance';
import type { Colour } from '../relief/brush';
import { Field } from '../relief/field';
import { Limbs, type Laid } from './limbs';
import type { GreatTree, Place, TreeGrown } from './tree-grown';

// Every leaf of a tree: where it hangs, from the foot of the trunk, in squares, z up; which way it points; how long it
// is; how far it has turned, from green to gold; and how much it is on the lit side of the cloud it is in.
interface Leaf { x: number; y: number; z: number; turn: number; long: number; gold: number; own: number; lit: number }

type Owns = readonly [a: number, b: number, c: number, d: number, e: number, f: number, g: number];
interface Masses { of: Int32Array; middles: readonly Place[]; far: Float32Array }

// The leaves of a great tree as they are seen from over it: thick about the ends of its twigs, light on the crowns of
// what they make together and dark in the hollows between, and turned to gold toward the edge.
export class Leaves {
  private static readonly hung = new WeakMap<TreeGrown, { leaves: readonly Leaf[]; over: Field; from: number }>();
  private static readonly fine = 3;
  private static readonly tones: readonly [Colour, Colour, Colour] = [[52, 82, 44], [112, 128, 48], [206, 158, 58]];
  readonly rgba: Float32Array;
  private constructor(private readonly laid: Laid) { this.rgba = new Float32Array(laid.wide * laid.tall * 4); }
  // Those that have come down, a few on the flags all about it and more by its roots, as gold as they will be.
  static fallen({ key, at: [ox, oy], crown: [w, h] }: GreatTree, laid: Laid): Leaves {
    const out = new Leaves(laid), chance = new Chance(`fallen ${key}`), { unit, left, top } = laid;
    for (let i = 0; i < w * h * 0.32; i++) {
      const [a, b, c, d, e, f] = this.owns(chance, i, 0), far = a ** 0.7 * 0.56, t = b * 6.283;
      const [x, y] = [ox + far * w * Math.cos(t), oy + far * h * Math.sin(t)];
      out.leaf({ x, y, z: 0, turn: c * 6.283, long: 0.17 + 0.13 * d, gold: 0.6 + 0.4 * e, own: f, lit: 0 },
        [(x - left) * unit, (y - top) * unit], 0.86);
    }
    return out;
  }
  // What is one leaf's own of it, each from 0 to 1.
  private static owns(chance: Chance, i: number, k: number): Owns {
    const [a, b, c, d, e, f, g] = [1, 2, 3, 4, 5, 6, 7].map(which => chance.at(i, k, which));
    return [a!, b!, c!, d!, e!, f!, g!];
  }
  static on(tree: TreeGrown, laid: Laid): Leaves { return new Leaves(laid).hang(tree); }
  private hang(tree: TreeGrown): this {
    const { laid } = this;
    const { leaves, over, from } = Leaves.of(tree), { at: [ox, oy] } = tree.tree;
    const { unit, left, top, wide, tall } = laid;
    for (const leaf of leaves) {
      const x = (leaf.x + ox - left) * unit, y = (leaf.y + oy - leaf.z * Limbs.lift - top) * unit, r = leaf.long * unit;
      if (x < -r || y < -r || x > wide + r || y > tall + r) { continue; }
      const light = Leaves.light(over, [(leaf.x + from) * Leaves.fine, (leaf.y + from) * Leaves.fine], leaf.z);
      this.leaf(leaf, [x, y], light * (1 + 0.62 * leaf.lit));
    }
    return this;
  }
  // Hung once for a tree, the lowest first; and how high they are all over it, gone soft.
  static of(tree: TreeGrown): { leaves: readonly Leaf[]; over: Field; from: number } {
    const had = this.hung.get(tree);
    if (had) { return had; }
    const chance = new Chance(`leaves ${tree.tree.key}`), leaves: Leaf[] = [], ends = new Set(tree.tips);
    const [w, h] = tree.tree.crown;
    const masses = this.masses(tree, 0.4), clouds = this.masses(tree, 0.17), limbs = this.limbs(tree);
    for (const [i, [x, y, z]] of tree.at.entries()) {
      const cloud = clouds.of[i]!;
      // They hang in clouds at the ends of the boughs, each about one branch, with clear air between and the limbs seen
      // in it; one branch in three is bare.
      if (cloud < 0 || tree.thick[i]! > 0.075 || z < 3 || chance.at(cloud, 0, 9) < 0.36
        || Math.hypot(x, y) < tree.tree.trunk * 0.8) {
        continue;
      }
      // Over a great limb they are few, so that it is followed from the trunk out to where it is thin.
      const [u, v] = [Math.floor((x + 64) * 3), Math.floor((y - z * Limbs.lift + 64) * 3)];
      if (limbs[v * 384 + u]! > chance.at(i, 0, 12)) { continue; }
      const far = Math.hypot(x / w, y / h) * 2, patch = chance.field(x, y, { across: 6, which: 8 });
      const lit = 0.62 * this.side(clouds, cloud, [x, y, z]) + 0.6 * this.side(masses, masses.of[i]!, [x, y, z]);
      for (let k = 0; k < (ends.has(i) ? 5 : i % 3 === 0 ? 2 : 0); k++) {
        const [a, b, c, d, e, f, own] = this.owns(chance, i, k), off = 0.42 * Math.sqrt(a), t = b * 6.283;
        const gold = Math.min(1, Math.max(0, 0.9 * far ** 2.4 + 0.9 * (patch - 0.55) + 0.4 * (c - 0.5)));
        leaves.push({ x: x + off * Math.cos(t), y: y + off * Math.sin(t), z: z + 0.5 * (d - 0.3),
          turn: t + 1.6 * (e - 0.5), long: 0.2 + 0.16 * f, gold, own, lit });
      }
    }
    leaves.sort((a, b) => a.z - b.z);
    const { fine } = this, from = Math.ceil(Math.hypot(w, h)), high = new Field(2 * from * fine, 2 * from * fine);
    for (const { x, y, z } of leaves) {
      const s = Math.floor((y + from) * fine) * high.wide + Math.floor((x + from) * fine);
      high.at[s] = Math.max(high.at[s]!, z);
    }
    const made = { leaves, over: high.blurred(fine * 0.8, 2), from };
    this.hung.set(tree, made);
    return made;
  }
  // Where the great limbs are as they are seen, three points to a square about the trunk: the more, the thicker.
  private static limbs({ at, thick }: TreeGrown): Float32Array {
    const wide = 384, out = new Float32Array(wide * wide);
    for (const [i, [x, y, z]] of at.entries()) {
      const own = thick[i]!, r = own * 3 + 1.2;
      if (own < 0.2) { continue; }
      const [cx, cy] = [(x + 64) * 3, (y - z * Limbs.lift + 64) * 3], much = Math.min(0.96, 0.6 + own);
      for (let v = Math.floor(cy - r); v <= cy + r; v++) {
        for (let u = Math.floor(cx - r); u <= cx + r; u++) {
          if (Math.hypot(u + 0.5 - cx, v + 0.5 - cy) < r) { out[v * wide + u] = Math.max(out[v * wide + u]!, much); }
        }
      }
    }
    return out;
  }
  // Every branch that is no thicker than so much, where it leaves what is thicker, with all that it carries: which each
  // piece of the tree is of, or none; and the middle of each and how far it goes.
  private static masses(tree: TreeGrown, thick: number): Masses {
    const of = new Int32Array(tree.at.length).fill(-1), sums: [number, number, number, number][] = [];
    for (const [i, [x, y, z]] of tree.at.entries()) {
      if (tree.thick[i]! > thick) { continue; }
      const before = of[tree.from[i]!] ?? -1;
      if (before < 0) { of[i] = sums.length; sums.push([0, 0, 0, 0]); } else { of[i] = before; }
      const sum = sums[of[i]!]!;
      sum[0] += x; sum[1] += y; sum[2] += z; sum[3]++;
    }
    const middles = sums.map(([x, y, z, n]): Place => [x / n, y / n, z / n]), far = new Float32Array(sums.length);
    for (const [i, [x, y, z]] of tree.at.entries()) {
      const middle = middles[of[i]!];
      if (middle) { far[of[i]!]! += Math.hypot(x - middle[0], y - middle[1], z - middle[2]) / sums[of[i]!]![3]; }
    }
    return { of, middles, far };
  }
  // How much a place is on that side of its cloud that the light comes from, from -1 to 1.
  private static side({ middles, far }: Masses, which: number, [x, y, z]: Place): number {
    const at = middles[which];
    if (!at) { return 0; }
    const r = far[which]! * 1.6 + 0.3;
    return Math.max(-1, Math.min(1, ((at[0] - x) * 0.5 + (at[1] - y) * 0.6 + (z - at[2]) * 0.62) / r));
  }
  // What is under the rest is dark; and of what is on top, that side of each swelling of it that the light comes to is
  // bright.
  private static light({ at, wide }: Field, [x, y]: readonly [number, number], z: number): number {
    const s = Math.floor(y) * wide + Math.floor(x), high = at[s]!, dx = at[s + 2]! - at[s - 2]!;
    const dy = at[s + 2 * wide]! - at[s - 2 * wide]!;
    const slope = Math.max(-0.56, Math.min(0.62, 0.17 * (dx * 0.6 + dy * 0.75)));
    return Math.max(0.16, Math.min(1.35, 0.66 + 0.6 * slope + 0.12 * Math.min(2, z - high - 0.4)));
  }
  // Pointed at both ends, folded along the middle, and lit on the one half more than on the other.
  private leaf({ turn, long, gold, own }: Leaf, [cx, cy]: readonly [number, number], light: number): void {
    const { rgba, laid: { wide, tall, unit } } = this, r = long * unit, [c, s] = [Math.cos(turn), Math.sin(turn)];
    const half = r * 0.42;
    const [green, turned, golden] = Leaves.tones, t = gold * 2;
    const [a, b, k] = t < 1 ? [green, turned, t] : [turned, golden, t - 1];
    const bright = light * (0.82 + 0.36 * own), fold = 0.16 * Math.sign(c * 0.75 - s * 0.6 || 1), fair = unit > 20;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(tall - 1, cy + r); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(wide - 1, cx + r); x++) {
        const [px, py] = [x + 0.5 - cx, y + 0.5 - cy], on = (px * c + py * s) / r, off = py * c - px * s;
        const edge = half * (1 - on * on) * (1 - 0.3 * on);
        const much = Math.min(1, Math.max(0, edge - Math.abs(off) + 0.5)) * Math.min(1, (half / 0.7));
        if (much <= 0 || on < -1 || on > 1) { continue; }
        const rib = fair ? 0.16 * Math.max(0, 1 - Math.abs(off) / (unit * 0.018)) : 0;
        const tone = bright * (1 + (off > 0 ? fold : -fold) + rib);
        const p = (y * wide + x) * 4, had = rgba[p + 3]! * (1 - much), all = had + much;
        for (let i = 0; i < 3; i++) {
          rgba[p + i] = (rgba[p + i]! * had + (a[i as 0] + (b[i as 0] - a[i as 0]) * k) * tone * much) / all;
        }
        rgba[p + 3] = all;
      }
    }
  }
}
