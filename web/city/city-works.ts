import type { City, CityBridge, CityWall, CityWater, Point } from 'kyr-cartographer';
import type { CityLand } from './city-land';
import type { CityMesh, How, U, V } from './city-mesh';
import { CityRoofs } from './city-roofs';
import { CityStuffs } from './city-stuffs';
import { Flat } from './flat';

type Of = Omit<How, 'out' | 'stuff'>;

// What is built of stone and is no house: the walls that go about a place, the bridges, and the banks the water is kept
// in by.
export class CityWorks {
  private readonly roofs: CityRoofs;
  private readonly stone = CityStuffs.of('ashlar');
  constructor(private readonly mesh: CityMesh, private readonly land: CityLand) { this.roofs = new CityRoofs(mesh); }
  // A wall goes up and down with the ground under it, with a walk along its top between two rows of teeth.
  wall({ line, high, thick }: CityWall, how: Of): void {
    const stone = { ...how, stuff: this.stone }, strips = Flat.strip(line, thick);
    for (const { at, on } of strips) {
      const [a, b, c, d] = at as [Point, Point, Point, Point], long = on[1]![0] - on[0]![0], many = Math.ceil(long / 6);
      const between = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      for (let i = 0; i < many; i++) {
        const [s, t] = [i / many, (i + 1) / many], on_ = [between(a, b, s), between(a, b, t), between(d, c, t), between(d, c, s)];
        const ground = on_.map(p => this.land.high(p)), top = Math.max(...ground) + high;
        this.roofs.slab(on_, [Math.min(...ground) - 1, top], { ...stone, size: [0, high] });
        for (const [p, q] of [[on_[1]!, on_[0]!], [on_[3]!, on_[2]!]] as const) {
          this.parapet([p, q], top, stone);
        }
      }
    }
  }
  private parapet([a, b]: readonly [Point, Point], top: number, how: Omit<How, 'out'>): void {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / long * 0.45, (b[0] - a[0]) / long * 0.45] as const;
    this.roofs.slab([a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], [top, top + 0.6], how);
    this.roofs.teeth([a, b], top + 0.6, 0.45, how);
  }
  // How high the way over a bridge is at a part of its length: from the one bank to the other, and up to its full
  // height over the middle.
  static deck({ line, high }: CityBridge, land: CityLand): (part: number) => number {
    const [a, b] = [line[0]!, line.at(-1)!].map(p => land.high(p)) as [number, number], up = Math.max(0, high - (a + b) / 2);
    return part => a + (b - a) * part + up * 4 * part * (1 - part);
  }
  bridge(bridge: CityBridge, how: Of): void {
    const { line: [a, ...rest], wide, arches } = bridge, b = rest.at(-1)!, deck = CityWorks.deck(bridge, this.land);
    const long = Math.hypot(b[0] - a![0], b[1] - a![1]), u = [(b[0] - a![0]) / long, (b[1] - a![1]) / long] as const;
    const at = (t: number, off: number): Point => [a![0] + u[0] * t - u[1] * off, a![1] + u[1] * t + u[0] * off];
    const many = Math.max(1, arches), span = long / many, pier = Math.min(2.4, span * 0.24), stone = { ...how, stuff: this.stone };
    // The under side of it, at so far along: an arch over each opening, and the river's bed at a pier.
    const under = (t: number): number => {
      const from = Math.min(many - 1, Math.floor(t / span)) * span + span / 2, x = Math.abs(t - from) / ((span - pier) / 2);
      return x >= 1 ? -2 : Math.sqrt(1 - x * x) * (deck(from / long) - 0.75);
    };
    const steps = [...Array.from({ length: many }, (_, i) => [0, ...Array.from({ length: 17 }, (__, k) =>
      (pier / 2 + (span - pier) * (1 - Math.cos(k / 16 * Math.PI)) / 2))].map(t => i * span + t)).flat(), long];
    for (let i = 1; i < steps.length; i++) {
      const [s, t] = [steps[i - 1]!, steps[i]!], solid = under((s + t) / 2) < -1, tops = [s, t].map(x => deck(x / long));
      const [p, q] = solid ? [-2, -2] : [Math.max(-2, under(s)), Math.max(-2, under(t))];
      for (const side of [-1, 1] as const) {
        this.mesh.face([[...at(s, side * wide / 2), p], [...at(t, side * wide / 2), q], [...at(t, side * wide / 2), tops[1]! + 0.7],
          [...at(s, side * wide / 2), tops[0]! + 0.7]], [[s, p], [t, q], [t, tops[1]! + 0.7], [s, tops[0]! + 0.7]],
        { ...stone, out: [-u[1] * side, u[0] * side, 0] });
        this.mesh.face([[...at(s, side * (wide / 2 - 0.4)), tops[0]!], [...at(t, side * (wide / 2 - 0.4)), tops[1]!],
          [...at(t, side * (wide / 2 - 0.4)), tops[1]! + 0.7], [...at(s, side * (wide / 2 - 0.4)), tops[0]! + 0.7]],
        [[s, 0], [t, 0], [t, 0.7], [s, 0.7]], { ...stone, out: [u[1] * side, -u[0] * side, 0] });
        this.over([s, t], [side * wide / 2, side * (wide / 2 - 0.4)], [tops[0]! + 0.7, tops[1]! + 0.7], { at, how: stone });
      }
      this.over([s, t], [-wide / 2 + 0.4, wide / 2 - 0.4], [tops[0]!, tops[1]!], { at, how: { ...how, stuff: CityStuffs.of('cobble') } });
      this.over([s, t], [-wide / 2, wide / 2], [p, q], { at, how: stone }, -1);
    }
    for (let i = 1; i < many; i++) { this.cutwater(i * span, [pier, wide], { at, how: stone, top: deck(i / many) }); }
  }
  private over([s, t]: U, [l, r]: U, [p, q]: U, { at, how }: { at: (t: number, off: number) => Point;
    how: Omit<How, 'out'> }, up = 1): void {
    this.mesh.face([[...at(s, l), p], [...at(t, l), q], [...at(t, r), q], [...at(s, r), p]], [[s, l], [t, l], [t, r], [s, r]],
      { ...how, out: [0, 0, up] });
  }
  // A pier's sharp end against the stream, each way, with a slope upon it.
  private cutwater(t: number, [pier, wide]: U, { at, how, top }: { at: (t: number, off: number) => Point; how: Omit<How, 'out'>;
    top: number }): void {
    for (const side of [-1, 1] as const) {
      const on = [at(t - pier / 2, side * wide / 2), at(t + pier / 2, side * wide / 2), at(t, side * (wide / 2 + pier * 0.8))];
      const high = top * 0.55, tip = at(t, side * wide / 2);
      this.roofs.slab(on, [-2, high], how);
      for (const end of [on[0]!, on[1]!]) {
        this.mesh.face([[...end, high], [...on[2]!, high], [...tip, high + 1.1]], [[0, 0], [1, 0], [1, 1.2]], { ...how,
          out: [end[0] - tip[0], end[1] - tip[1], 1] });
      }
    }
  }
  // Where the ground stands over the water, all round: of stone along a quay, and of earth elsewhere.
  bank({ outline, kind }: CityWater, { ways }: City, how: Of): void {
    const quays = ways.filter(w => w.kind === 'quay' || w.paved === 'cobble' || w.paved === 'ashlar').flatMap(w => w.line.slice(1).map((b, i) => [w.line[i]!, b] as const));
    for (const { a, b, out, long } of Flat.sides(outline)) {
      const many = Math.ceil(long / 4);
      for (let i = 0; i < many; i++) {
        const [p, q] = [i / many, (i + 1) / many].map((t): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) as [Point, Point];
        const tops = [p, q].map(s => this.land.high(s)), by: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        if (Math.max(...tops) < 0.05) { continue; }
        const stone = kind !== 'river' || quays.some(line => CityWorks.off(by, line) < 7);
        const points: V[] = [[...p, -2], [...q, -2], [...q, tops[1]!], [...p, tops[0]!]];
        const from = i / many * long, to = (i + 1) / many * long;
        this.mesh.face(points, [[from, -2], [to, -2], [to, tops[1]!], [from, tops[0]!]], { ...how, size: [0, 0],
          stuff: stone ? this.stone : CityStuffs.of('earth'), out: [-out[0], -out[1], 0] });
      }
    }
  }
  private static off([x, y]: Point, [[a, b], [c, d]]: readonly [Point, Point]): number {
    const [u, v] = [c - a, d - b], t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
    return Math.hypot(x - a - u * t, y - b - v * t);
  }
}
