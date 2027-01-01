import type { CityGrown, CityStood, Point } from 'kyr-cartographer';
import type { CityLand } from './city-land';
import type { CityMesh, How, U, V } from './city-mesh';
import { CityRoofs } from './city-roofs';
import { CityStuffs } from './city-stuffs';
import { Flat } from './flat';

type Of = Omit<How, 'out' | 'stuff'>;

// What grows in a city, and what stands out of doors in it.
export class CityThings {
  private readonly roofs: CityRoofs;
  constructor(private readonly mesh: CityMesh, private readonly land: CityLand) { this.roofs = new CityRoofs(mesh); }
  private static readonly ball = CityThings.balled();
  // Twenty faces, each cut in four: round enough for a bough.
  private static balled(): readonly (readonly [V, V, V])[] {
    const g = (1 + Math.sqrt(5)) / 2, all: V[] = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g],
      [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(v => this.unit(v as unknown as V));
    const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6],
      [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    return faces.flatMap(f => {
      const [a, b, c] = f.map(i => all[i]!) as [V, V, V], mid = (p: V, q: V): V => this.unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]]);
      const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)];
      return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as [V, V, V][];
    });
  }
  private static unit([x, y, z]: V): V { const long = Math.hypot(x, y, z) || 1; return [x / long, y / long, z / long]; }
  // chance: a number from 0 to 1 for each thing asked of this one.
  grown({ at: [x, y], wide, high, kind }: CityGrown, chance: (what: number) => number, how: Of): void {
    const foot = this.land.high([x, y]), leaf = { ...how, stuff: CityStuffs.of('leaf') };
    if (kind === 'hedge' || kind === 'vine') {
      this.lump([x, y, foot + high * 0.45], [wide / 2, wide / 2, high * 0.55], leaf, 0);
      return;
    }
    this.roofs.slab(CityThings.round([x, y], Math.max(0.12, wide * 0.05), 5), [foot - 0.5, foot + high * 0.42], { ...how,
      stuff: CityStuffs.of('bark') });
    if (kind === 'poplar') {
      for (const [up, r] of [[0.32, 0.8], [0.55, 1], [0.78, 0.7]] as const) {
        this.lump([x, y, foot + high * up], [wide / 2 * r, wide / 2 * r, high * 0.26], leaf, chance(1) * 6);
      }
      return;
    }
    const many = 6;
    for (let i = 0; i < many; i++) {
      const turn = (i / many + chance(2) * 0.3) * 2 * Math.PI, far = wide * (0.16 + 0.16 * chance(3 + i)), r = wide * (0.2 + 0.12 * chance(9 + i));
      this.lump([x + Math.cos(turn) * far, y + Math.sin(turn) * far, foot + high * (0.36 + 0.3 * chance(15 + i))], [r, r, r * 0.9], leaf, turn);
    }
    this.lump([x, y, foot + high - wide * 0.3], [wide * 0.3, wide * 0.3, wide * 0.3], leaf, 1);
  }
  private static round([x, y]: Point, r: number, many: number): Point[] {
    return Array.from({ length: many }, (_, i): Point => [x + r * Math.cos(i / many * 2 * Math.PI), y + r * Math.sin(i / many * 2 * Math.PI)]);
  }
  private lump([x, y, z]: V, [a, b, c]: V, how: Omit<How, 'out'>, turn: number): void {
    const [s, t] = [Math.sin(turn), Math.cos(turn)], turned = ([u, v, w]: V): V => [u * t - v * s, u * s + v * t, w];
    for (const face of CityThings.ball) {
      const on = face.map(turned) as [V, V, V];
      this.mesh.face(on.map(([u, v, w]): V => [x + u * a, y + v * b, z + w * c]), on.map(([u, v, w]): U => [x + u * a + v, z + w * c + v]),
        { ...how, out: on[0], smooth: on });
    }
  }
  stood({ at, turned, wide, kind }: CityStood, over: number, how: Of): void {
    const foot = this.land.high(at) + over, turn = turned * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
    const put = ([x, y]: Point): Point => [at[0] + x * c - y * s, at[1] + x * s + y * c];
    const box = (l: number, t: number, r: number, b: number): Point[] => ([[l, t], [r, t], [r, b], [l, b]] as Point[]).map(put);
    const of = (stuff: Parameters<typeof CityStuffs.of>[0]): Omit<How, 'out'> => ({ ...how, stuff: CityStuffs.of(stuff) }), w = wide / 2;
    const { roofs } = this;
    if (kind === 'lamp') {
      roofs.slab(box(-0.06, -0.06, 0.06, 0.06), [foot, foot + 2.1], of('lead'));
      roofs.slab(box(-0.16, -0.16, 0.16, 0.16), [foot + 2.1, foot + 2.5], of('lamp'));
      roofs.slab(box(-0.22, -0.22, 0.22, 0.22), [foot + 2.5, foot + 2.58], of('lead'));
    } else if (kind === 'stall') {
      roofs.slab(box(-w, -w * 0.6, w, w * 0.6), [foot, foot + 0.65], of('boards'));
      const [a, b, d, e] = box(-w * 1.15, -w * 0.9, w * 1.15, w * 0.9) as [Point, Point, Point, Point], low = foot + 1.3, top = foot + 1.9;
      const [l, r] = [put([-w * 1.15, 0]), put([w * 1.15, 0])];
      this.mesh.face([[...a, low], [...b, low], [...r, top], [...l, top]], [[0, 0], [wide * 1.15, 0], [wide * 1.15, 1], [0, 1]], { ...of('cloth'), out: [s, -c, 1] });
      this.mesh.face([[...e, low], [...d, low], [...r, top], [...l, top]], [[0, 0], [wide * 1.15, 0], [wide * 1.15, 1], [0, 1]], { ...of('cloth'), out: [-s, c, 1] });
    } else if (kind === 'boat') {
      const hull = ([[-w, 0], [-w * 0.55, -w * 0.3], [w * 0.5, -w * 0.3], [w, 0], [w * 0.5, w * 0.3], [-w * 0.55, w * 0.3]] as Point[]).map(put);
      roofs.slab(hull, [over ? foot : 0, (over ? foot : 0) + 0.35], of('boards'));
      if (wide > 4) { roofs.slab(box(-0.08, -0.08, 0.08, 0.08), [0, wide * 1.1], of('boards')); }
    } else if (kind === 'statue' || kind === 'fountain') {
      roofs.slab(CityThings.round(at, w, 8), [foot - 0.5, foot + 0.5], of('marble'));
      roofs.slab(CityThings.round(at, w * 0.3, 6), [foot, foot + 1.6], of('marble'));
      this.lump([...at, foot + 2.4], [w * 0.28, w * 0.28, 0.9], of(kind === 'statue' ? 'copper' : 'marble'), 0);
    } else if (kind === 'crane') {
      roofs.slab(box(-0.5, -0.5, 0.5, 0.5), [foot, foot + 3.4], of('boards'));
      const tip = put([wide, 0]), root = put([-0.6, 0]), [p, q] = [put([-0.6, 0.16]), put([wide, 0.16])];
      this.mesh.face([[...root, foot + 3], [...p, foot + 3], [...q, foot + 6.4], [...tip, foot + 6.4]], [[0, 0], [0, 0.2], [4, 0.2], [4, 0]], { ...of('boards'), out: [0, 0, 1] });
    } else {
      roofs.slab(box(-w, -w * 0.6, w, w * 0.6), [foot + 0.3, foot + 0.9], of('boards'));
    }
  }
  static outline(at: Point, r: number, many: number): Point[] { return CityThings.round(at, r, many); }
  static long(line: readonly Point[]): number { return Flat.sides(line).reduce((n, s) => n + s.long, 0); }
}
