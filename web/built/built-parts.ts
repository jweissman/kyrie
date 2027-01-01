import type { Point } from 'kyr-cartographer';
import type { Faces, How, U, V } from './built-mesh';
import { BuiltStuffs } from './built-stuffs';

type Stuff = Parameters<typeof BuiltStuffs.of>[0];

// How the end of a beam lies: which way is aside and which is over, and how far it goes each way.
interface End { aside: V; over: V; broad: number; deep: number }

// The parts that things made by carpenters, potters and riggers are put together from: beams, plates, and what is
// turned on a wheel. Of each, only so much is laid as lies between two heights, since a town is drawn storey by storey.
export class BuiltParts {
  constructor(private readonly mesh: Faces, private readonly how: Pick<How, 'thing' | 'own'>,
    private readonly between: U) {}
  // A beam from one place to another, so broad and so deep.
  beam(from: V, to: V, [broad, deep]: U, stuff: Stuff): void {
    const cut = this.cut(from, to);
    if (!cut) { return; }
    const [a, b] = cut, way = BuiltParts.unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const aside = Math.abs(way[2]) > 0.95 ? [1, 0, 0] as const : BuiltParts.unit([-way[1], way[0], 0]);
    const over = BuiltParts.across(way, aside), long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const end = { aside, over, broad, deep };
    for (const [i, j, k, l, wide] of [[1, 1, 1, -1, deep], [-1, -1, -1, 1, deep], [1, 1, -1, 1, broad],
      [-1, -1, 1, -1, broad]] as const) {
      const out = i === k ? BuiltParts.on([0, 0, 0], [aside, i]) : BuiltParts.on([0, 0, 0], [over, j]);
      this.face([BuiltParts.corner(a, end, [i, j]), BuiltParts.corner(b, end, [i, j]), BuiltParts.corner(b, end, [k,
        l]), BuiltParts.corner(a, end, [k, l])], [[0, 0], [0, long], [wide, long], [wide, 0]],
        stuff, out);
    }
    for (const [p, side] of [[a, -1], [b, 1]] as const) {
      this.face([BuiltParts.corner(p, end, [1, 1]), BuiltParts.corner(p, end, [1, -1]), BuiltParts.corner(p, end, [-1,
        -1]), BuiltParts.corner(p, end, [-1, 1])], [[0, 0], [deep, 0], [deep, broad], [0,
        broad]],
        stuff, BuiltParts.on([0, 0, 0], [way, side]));
    }
  }
  // A beam all along a line, from each of its places to the next.
  run(line: readonly V[], size: U, stuff: Stuff): void {
    for (const [i, p] of line.slice(1).entries()) { this.beam(line[i]!, p, size, stuff); }
  }
  // A flat piece, laid where its middle is.
  plate(points: readonly V[], on: readonly U[], stuff: Stuff, out: V): void {
    const up = points.reduce((sum, p) => sum + p[2], 0) / points.length;
    if (up >= this.between[0] && up < this.between[1]) { this.face(points, on, stuff, out); }
  }
  // What is turned about an upright line: how far out it goes, and how high, ring by ring.
  turned([x, y]: Point, rings: readonly U[], stuff: Stuff, sides = 8): void {
    for (const [k, next] of rings.slice(1).entries()) {
      const was = rings[k]!, lean = was[0] - next[0], rise = next[1] - was[1];
      for (let i = 0; i < sides; i++) {
        const turn = (i + 1) / sides * 2 * Math.PI, out = [Math.cos(turn) * rise, Math.sin(turn) * rise, lean] as const;
        const wide = 2 * Math.PI / sides, [l, r] = [i * wide, (i + 1) * wide];
        this.plate([BuiltParts.ring([x, y], (i + 0.5) / sides, was), BuiltParts.ring([x, y], (i + 1 + 0.5) / sides,
          was), BuiltParts.ring([x, y], (i + 1 + 0.5) / sides, next), BuiltParts.ring([x, y], (i + 0.5) / sides, next)],
          [[l, was[1]], [r, was[1]], [r, next[1]], [l, next[1]]], stuff, out);
      }
    }
  }
  private face(points: readonly V[], on: readonly U[], stuff: Stuff, out: V): void {
    this.mesh.face(points, on, { ...this.how, stuff: BuiltStuffs.of(stuff), out });
  }
  // So much of a line as is between the two heights.
  private cut(a: V, b: V): readonly [V, V] | undefined {
    const [low, high] = this.between, rise = b[2] - a[2];
    if (Math.abs(rise) < 1e-6) { return a[2] >= low && a[2] < high ? [a, b] : undefined; }
    const [s, t] = [(low - a[2]) / rise, (high - a[2]) / rise].sort((p, q) => p - q) as [number, number];
    const [from, to] = [Math.max(0, s), Math.min(1, t)];
    return to - from < 1e-6 ? undefined : [BuiltParts.part(a, b, from), BuiltParts.part(a, b, to)];
  }
  static part(a: V, b: V, t: number): V {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  private static on(p: V, ...by: readonly (readonly [V, number])[]): V {
    return by.reduce<V>(([x, y, z], [way, far]) => [x + way[0] * far, y + way[1] * far, z + way[2] * far], p);
  }
  private static corner(p: V, { aside, over, broad, deep }: End, [i, j]: U): V {
    return this.on(p, [aside, i * broad / 2], [over, j * deep / 2]);
  }
  // A place on a ring, by how much of the way round it is.
  private static ring([x, y]: Point, part: number, [far, up]: U): V {
    return [x + far * Math.cos(part * 2 * Math.PI), y + far * Math.sin(part * 2 * Math.PI), up];
  }
  private static across(a: V, b: V): V {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  private static unit([x, y, z]: V): V { const long = Math.hypot(x, y, z) || 1; return [x / long, y / long, z / long]; }
}
