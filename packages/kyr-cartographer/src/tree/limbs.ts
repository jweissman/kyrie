import type { Colour } from '../relief/brush';
import type { Wood } from './tree-grown';

// A picture of its own, as far as it goes: which square its corner is on, how many points there are to one; and its
// paint, with how solid it is.
export interface Laid { wide: number; tall: number; unit: number; left: number; top: number }

type Seen = [x: number, y: number, z: number];
// One length of wood on the picture: its two ends in points, how thick it is at each in squares, and how far along it
// is.
interface Length { a: Seen; b: Seen; ra: number; rb: number; begun: number; done: number; solid: number }

// The boughs of a tree as they are seen from over it: each round, lit from the upper left, its bark running along it,
// and the higher over the lower with their shadow on them. What is higher stands a little farther up the page.
export class Limbs {
  // How far up the page a square of height is.
  static readonly lift = 0.42;
  private static readonly light: Colour = [-0.46, -0.55, 0.7];
  private static readonly shade: Colour = [15, 15, 24];
  private static readonly bark: Colour = [184, 158, 134];
  private static readonly orders = new WeakMap<Wood, Int32Array>();
  readonly rgba: Float32Array;
  readonly high: Float32Array;
  // What is over each place, by how high it is, a few points to a square.
  private readonly over: Float32Array[];
  private readonly across: number;
  // What goes on from each: the thickest of what grew out of it.
  private readonly next: Int32Array;
  private static readonly fine = 5;
  private static readonly slabs = 7;
  private static readonly slab = 1.6;
  constructor(private readonly tree: Wood, private readonly laid: Laid) {
    this.rgba = new Float32Array(laid.wide * laid.tall * 4);
    this.high = new Float32Array(laid.wide * laid.tall).fill(-1);
    this.across = Math.ceil(laid.wide / laid.unit * Limbs.fine) + 1;
    const down = Math.ceil(laid.tall / laid.unit * Limbs.fine) + 1;
    this.over = Array.from({ length: Limbs.slabs + 1 }, () => new Float32Array(this.across * down));
    this.next = new Int32Array(tree.at.length).fill(-1);
    for (const [i, from] of tree.from.entries()) {
      if (from < 0) { continue; }
      const had = this.next[from]!;
      if (had < 0 || tree.thick[i]! > tree.thick[had]!) { this.next[from] = i; }
    }
    this.shadows(down);
    for (const i of Limbs.order(tree)) { this.limb(i); }
  }
  // The highest first, so that no bark is worked out where it is not seen.
  private static order(tree: Wood): Int32Array {
    const had = this.orders.get(tree)
      ?? Int32Array.from(tree.at.keys()).filter(i => tree.from[i]! >= 0)
        .sort((a, b) => tree.at[b]![2] - tree.at[a]![2]);
    this.orders.set(tree, had);
    return had;
  }
  // Where a place of the tree is on the picture, in points.
  private on(i: number): Seen {
    const { tree: { at, tree: { at: [ox, oy] } }, laid: { unit, left, top } } = this, [x, y, z] = at[i]!;
    return [(x + ox - left) * unit, (y + oy - z * Limbs.lift - top) * unit, z];
  }
  // How much wood there is over each height, gone a little soft.
  private shadows(down: number): void {
    const { tree, over, across, laid: { unit } } = this, { fine, slab, slabs } = Limbs;
    for (let i = 0; i < tree.at.length; i++) {
      if (tree.from[i]! < 0) { continue; }
      const [x, y, z] = this.on(i), wide = tree.thick[i]! * fine;
      const k = Math.min(slabs - 1, Math.max(0, Math.floor(z / slab)));
      // It lies down and to the right of what throws it.
      const [cx, cy] = [x / unit * fine + 1.6, y / unit * fine + 2.6], r = Math.ceil(wide + 0.5);
      const much = Math.min(1, wide * 1.4);
      for (let v = Math.floor(cy - r); v <= cy + r; v++) {
        for (let u = Math.floor(cx - r); u <= cx + r; u++) {
          if (u < 0 || v < 0 || u >= across || v >= down) { continue; }
          const near = Math.max(0, Math.min(1, wide + 0.5 - Math.hypot(u - cx, v - cy))) * much, s = v * across + u;
          if (near > over[k]![s]!) { over[k]![s] = near; }
        }
      }
    }
    for (let k = slabs - 1; k >= 0; k--) {
      const [own, up] = [over[k]!, over[k + 1]!];
      for (let s = 0; s < own.length; s++) { own[s] = own[s]! + up[s]! * 0.86; }
    }
  }
  private shaded(x: number, y: number, z: number): number {
    const { over, across, laid: { unit } } = this, { fine, slab, slabs } = Limbs;
    const k = Math.min(slabs, Math.floor(z / slab + 1)), at = over[k]!, u = x / unit * fine, v = y / unit * fine;
    const i = Math.min(across - 2, Math.floor(u)), j = Math.floor(v), p = u - i, q = v - j, s = j * across + i;
    const a = at[s]! + (at[s + 1]! - at[s]!) * p;
    const b = (at[s + across] ?? 0) + ((at[s + across + 1] ?? 0) - (at[s + across] ?? 0)) * p;
    return Math.exp(-0.85 * (a + (b - a) * q));
  }
  // From where it grew to where it is. What is thick is gone over in short lengths on a bend, so that no joint is seen.
  private limb(i: number): void {
    const { tree, laid: { unit } } = this, from = tree.from[i]!, solid = tree.solid?.[i] ?? 1;
    if (!solid) { return; }
    const end = this.on(i), foot = this.on(from), wide = tree.thick[i]!;
    // Where a thin one leaves a thick one it is thin from the first.
    const first = Math.min(tree.thick[from]!, wide * 1.25), [begun, done] = [tree.along[from]!, tree.along[i]!];
    if (wide * unit < 2.5) { this.length({ a: foot, b: end, ra: first, rb: wide, begun, done, solid }); return; }
    const before = this.on(Math.max(0, tree.from[from]!)), after = this.on(this.next[i]! < 0 ? i : this.next[i]!);
    const n = wide > 0.5 ? 6 : 4;
    const side = tree.thick[from]! > wide * 1.3 ? foot : before;
    let last = foot, wideLast = first, far = begun;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const at = [0, 1, 2].map(d => Limbs.bent([side[d as 0], foot[d as 0], end[d as 0], after[d as 0]], t)) as Seen;
      const own = first + (wide - first) * t, on = begun + (done - begun) * t;
      this.length({ a: last, b: at, ra: wideLast, rb: own, begun: far, done: on, solid });
      last = at; wideLast = own; far = on;
    }
  }
  private static bent([a, b, c, d]: readonly [number, number, number, number], t: number): number {
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  }
  // Every point within its thickness, as high as the round of it is there.
  private length({ a: [ax, ay, az], b: [bx, by, bz], ra: wa, rb: wb, begun, done, solid }: Length): void {
    const { laid: { wide, tall, unit }, high } = this, [ra, rb] = [wa * unit, wb * unit], [dx, dy] = [bx - ax, by - ay];
    const long = Math.hypot(dx, dy) || 1e-6, r = Math.max(ra, rb, 0.5) + 1, [ux, uy] = [dx / long, dy / long];
    const [lx, ly, lz] = Limbs.light;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= Math.min(tall - 1, Math.max(ay, by) + r); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.min(wide - 1, Math.max(ax, bx) + r); x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay, on = (px * dx + py * dy) / (long * long);
        const t = Math.min(1, Math.max(0, on));
        const off = Math.hypot(px - dx * t, py - dy * t), real = ra + (rb - ra) * t, own = Math.max(0.42, real);
        // What is thinner than a point is not drawn as wide as one, but fainter.
        const much = Math.min(1, own - off + 0.5) * Math.min(1, (real / 0.42) ** 0.7);
        if (much <= 0) { continue; }
        const round = Math.sqrt(Math.max(0, 1 - (off / own) ** 2)), z = az + (bz - az) * t + round * own / unit;
        const s = y * wide + x;
        // Under the ground it is not seen. Where two of a height meet they go into one another; and what is behind the
        // edge of another is seen through no more than that leaves.
        const had = this.rgba[s * 4 + 3]!, soft = Math.min(0.3, own / unit * 0.3);
        const over = had > 0.99 ? (z - high[s]!) / soft + 0.5 : 1;
        if (over <= 0 || z * unit * 0.4 + 0.5 <= 0) { continue; }
        const side = (px * uy - py * ux) / own;
        const lit = Math.max(0, side * (uy * lx - ux * ly) + Math.sqrt(Math.max(0, 1 - side * side)) * lz);
        const wood = own / unit;
        const bark = own < 1.6 ? 0.5 : this.barked(begun + (done - begun) * on,
          Math.asin(Math.max(-1, Math.min(1, side))) * wood, wood);
        const covers = much * Math.min(1, over) * solid * Math.min(1, z * unit * 0.4 + 0.5);
        this.put(s, had <= 0.99 && z < high[s]! ? -covers : covers, z,
          (0.14 + 0.95 * lit) * (0.5 + 0.9 * bark) * this.shaded(x, y, z) * (0.5 + 0.052 * z));
      }
    }
  }
  // covers: how much of the point it covers, less than nothing where it is behind what is there.
  private put(s: number, covers: number, z: number, tone: number): void {
    const { rgba, high } = this, p = s * 4, was = rgba[p + 3]!, behind = covers < 0, much = Math.abs(covers);
    const own = behind ? much * (1 - was) : much;
    const had = behind ? was : was * (1 - much);
    const all = had + own, light = Limbs.bark;
    if (all <= 0) { return; }
    for (let k = 0; k < 3; k++) {
      // Cool in the shade, and warm where the sun is on it.
      const colour = Limbs.shade[k as 0] + (light[k as 0] - Limbs.shade[k as 0]) * tone;
      rgba[p + k] = (rgba[p + k]! * had + colour * own) / all;
    }
    rgba[p + 3] = all; high[s] = Math.max(high[s]!, z);
  }
  // Ridges that run along it, long and broken, and lie closer the thinner it is; on a twig there are none.
  private barked(along: number, about: number, thick: number): number {
    if (thick < 0.1) { return 0.5; }
    const fine = Math.max(-3, Math.min(0.99, Math.log2(thick))), whole = Math.floor(fine), t = fine - whole;
    const a = this.ridges(along, about, 1 / (0.34 * 2 ** whole));
    const own = t < 0.02 ? a : a * (1 - t) + this.ridges(along, about, 1 / (0.34 * 2 ** (whole + 1))) * t;
    return 0.5 + (own - 0.5) * Math.min(1, (thick - 0.1) * 5);
  }
  private ridges(along: number, about: number, by: number): number {
    const bend = (Limbs.uneven(along * by * 0.22 + 9, about * by * 0.5) - 0.5) * 0.9, on = about * by * 2.1 + bend;
    const a = Limbs.uneven(along * by * 0.11, on), b = Limbs.uneven(along * by * 0.7 + 40, about * by * 5 + bend);
    const crack = Math.max(0, 1 - Math.abs(a - 0.5) * 11)
      * Math.min(1, Math.max(0, Limbs.uneven(along * by * 0.4 + 70, on * 0.8) * 3.2 - 0.9));
    return Math.min(1, Math.max(0, 0.5 + (Math.abs(a - 0.5) - 0.2) * 0.9 + (b - 0.5) * 0.45 - 0.62 * crack));
  }
  static uneven(x: number, y: number): number {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
    const a = this.hash(i, j), b = this.hash(i + 1, j), c = this.hash(i, j + 1), d = this.hash(i + 1, j + 1);
    return a + (b - a) * s + (c + (d - c) * s - a - (b - a) * s) * t;
  }
  private static hash(i: number, j: number): number {
    let n = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1);
    n = Math.imul(n ^ n >>> 15, 0x85ebca6b);
    return ((n ^ n >>> 13) >>> 0) / 4294967296;
  }
}
