import type { CityMass } from 'kyr-cartographer';
import type { Point } from 'kyr-cartographer';
import type { CityMesh, How, U, V } from './city-mesh';
import { CityStuffs } from './city-stuffs';
import { Flat } from './flat';

// The top of one mass: its roof by its kind, over walls whose top is at base. A roof comes a little way out over its
// walls, and has an edge that is seen.
export class CityRoofs {
  // How far out a roof comes, and how thick its edge is, in squares.
  private static readonly eaves = 0.32;
  private static readonly thick = 0.16;
  constructor(private readonly mesh: CityMesh) {}
  on(mass: CityMass, base: number, how: Omit<How, 'out' | 'stuff'>): void {
    const of = { ...how, stuff: CityStuffs.of(mass.covered), windows: 0 };
    switch (mass.roof) {
      case 'gable': this.gable(mass, base, of); return;
      case 'hip': this.hipped(mass, base, [[1, 1]], of); return;
      case 'mansard': this.hipped(mass, base, [[0.3, 0.68], [1, 1]], of); return;
      case 'cone': this.turned(mass, base, [[1, 0], [0, 1]], of); return;
      // Flared at the foot, as they are so that the rain is thrown clear.
      case 'spire': this.turned(mass, base, [[1, 0], [0.8, 0.07], [0.66, 0.17], [0, 1]], of); return;
      case 'dome': this.turned(mass, base, CityRoofs.domed, of); return;
      case 'battlement': this.battled(mass, base, of); return;
      case 'flat': this.parapet(mass, base, of); return;
      default: this.level(mass.outline, base, of);
    }
  }
  private static readonly domed: readonly U[] = [[0.97, 0], ...Array.from({ length: 9 }, (_, i): U => {
    const turn = i / 8 * Math.PI / 2;
    return [0.97 * Math.cos(turn), Math.sin(turn)];
  })];
  // Flat, with its edge drawn up a little round it.
  private level(line: readonly Point[], at: number, how: Omit<How, 'out'>): void {
    for (const p of Flat.pieces([line])) { this.mesh.face(p.map(([x, y]): V => [x, y, at]), p, { ...how, out: [0, 0, 1] }); }
  }
  private parapet({ outline, walls }: CityMass, base: number, how: Omit<How, 'out'>): void {
    this.level(outline, base - 0.25, how);
    this.rim(outline, [base - 0.3, base + 0.3], { ...how, stuff: CityStuffs.of(walls) }, 0.3);
  }
  // A wall that goes round within a line, so thick, from the one height to the other.
  private rim(line: readonly Point[], [foot, top]: U, how: Omit<How, 'out'>, thick: number): void {
    const inner = Flat.grown(line, -thick);
    for (const [i, a] of line.entries()) {
      const j = (i + 1) % line.length, b = line[j]!;
      this.slab([a, b, inner[j]!, inner[i]!], [foot, top], how);
    }
  }
  // Something upright with a flat top, by what it stands on.
  slab(on: readonly Point[], [foot, top]: U, how: Omit<How, 'out'>): void {
    for (const { a, b, out, long } of Flat.sides(on)) {
      this.mesh.face([[...a, foot], [...b, foot], [...b, top], [...a, top]], [[0, foot], [long, foot], [long, top],
        [0, top]], { ...how, out: [...out, 0] });
    }
    this.mesh.face(on.map(([x, y]): V => [x, y, top]), on, { ...how, out: [0, 0, 1] });
  }
  // Teeth along the top of its walls, which come out a little on a row of stones, and a floor within them.
  private battled({ outline, walls }: CityMass, base: number, how: Omit<How, 'out'>): void {
    const line = Flat.grown(outline, 0.35), stone = { ...how, stuff: CityStuffs.of(walls) }, inner = Flat.grown(line, -0.5);
    this.level(outline, base - 0.1, how);
    for (const [i, { a, b, out }] of Flat.sides(line).entries()) {
      const { a: c, b: d } = Flat.sides(outline)[i] ?? { a, b };
      this.mesh.face([[...c, base - 0.9], [...d, base - 0.9], [...b, base - 0.35], [...a, base - 0.35]],
        [[0, 0], [1, 0], [1, 0.6], [0, 0.6]], { ...stone, out: [...out, -0.3] });
    }
    for (const [i, a] of line.entries()) {
      const j = (i + 1) % line.length;
      this.slab([a, line[j]!, inner[j]!, inner[i]!], [base - 0.35, base + 0.45], stone);
      this.teeth([a, line[j]!], base + 0.45, 0.5, stone);
    }
  }
  // Teeth from one end to the other, a half one at each corner, on the inner side of a line that goes round.
  teeth([a, b]: readonly [Point, Point], top: number, thick: number, how: Omit<How, 'out'>): void {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.max(1, Math.round(long / 1.7)), each = long / many;
    const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long] as const, n = [-u[1] * thick, u[0] * thick] as const;
    for (let i = 0; i <= many; i++) {
      const from = Math.max(0, (i - 0.28) * each), to = Math.min(long, (i + 0.28) * each);
      const [p, q] = [from, to].map((t): Point => [a[0] + u[0] * t, a[1] + u[1] * t]) as [Point, Point];
      this.slab([p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], [top, top + 0.85], how);
    }
  }
  // Which way the ridge goes, and from where to where the outline lies across it.
  static ridge({ outline, along }: Pick<CityMass, 'outline' | 'along'>): { across: Point; middle: number; half: number } {
    const longest = Flat.sides(outline).reduce((a, b) => (b.long > a.long ? b : a));
    const turn = along === undefined ? Math.atan2(longest.b[1] - longest.a[1], longest.b[0] - longest.a[0]) : along * 2 * Math.PI;
    const across = [-Math.sin(turn), Math.cos(turn)] as const, off = outline.map(p => p[0] * across[0] + p[1] * across[1]);
    const [least, most] = [Math.min(...off), Math.max(...off)];
    return { across, middle: (least + most) / 2, half: (most - least) / 2 };
  }
  private gable(mass: CityMass, base: number, how: Omit<How, 'out'>): void {
    const { across, middle, half } = CityRoofs.ridge(mass), { eaves, thick } = CityRoofs, steep = mass.rise / half;
    const line = Flat.grown(mass.outline, eaves), slant = Math.hypot(1, steep);
    for (const side of [1, -1] as const) {
      const way = [across[0] * side, across[1] * side] as const, from = middle * side;
      const off = ([x, y]: Point): number => x * way[0] + y * way[1] - from;
      const top = (p: Point): number => base + mass.rise - off(p) * steep + thick;
      for (const piece of Flat.pieces([Flat.cut(line, way, from)])) {
        this.mesh.face(piece.map((p): V => [...p, top(p)]), piece.map((p): U => [p[0] * way[1] - p[1] * way[0],
          (half + eaves - off(p)) * slant]), { ...how, out: [way[0], way[1], 1] });
      }
      this.edged(Flat.cut(line, way, from).map((p): V => [...p, top(p)]), how, off);
    }
  }
  // The edge of a roof all round, but where it goes over the ridge.
  private edged(line: readonly V[], how: Omit<How, 'out'>, ridge?: (at: Point) => number): void {
    for (const { a, b, out, long } of Flat.sides(line.map(([x, y]): Point => [x, y]))) {
      if (ridge && ridge(a) < 1e-3 && ridge(b) < 1e-3) { continue; }
      const [p, q] = [a, b].map(s => line.find(v => v[0] === s[0] && v[1] === s[1])!) as [V, V], { thick } = CityRoofs;
      this.mesh.face([p, q, [q[0], q[1], q[2] - thick], [p[0], p[1], p[2] - thick]], [[0, thick], [long, thick], [long, 0],
        [0, 0]], { ...how, out: [...out, 0] });
    }
  }
  // A slope up from every side, each as far as it is the nearest. steps: how far in from the walls to the middle, and
  // how high by then.
  private hipped(mass: CityMass, base: number, steps: readonly U[], how: Omit<How, 'out'>): void {
    if (!Flat.bulges(mass.outline)) { this.gable(mass, base, how); return; }
    const { eaves, thick } = CityRoofs, line = Flat.grown(mass.outline, eaves), sides = Flat.sides(line);
    const { half } = CityRoofs.ridge(mass), whole = half + eaves, from = sides.map(s => s.a[0] * s.out[0] + s.a[1] * s.out[1]);
    for (const [i, { a, b, out }] of sides.entries()) {
      let piece: Point[] = [...line];
      for (const [j, other] of sides.entries()) {
        if (i !== j) { piece = Flat.cut(piece, [out[0] - other.out[0], out[1] - other.out[1]], from[i]! - from[j]!); }
      }
      let was: U = [0, 0];
      for (const step of steps) {
        const [low, high] = [was, step].map(([part]) => from[i]! - part * whole) as [number, number], [foot, top] = [was[1], step[1]];
        const steep = (top - foot) * mass.rise / (low - high), slant = Math.hypot(1, steep), last = step === steps.at(-1);
        const cut = Flat.cut(piece, [-out[0], -out[1]], -low), on = last ? cut : Flat.cut(cut, out, high);
        const off = (p: Point): number => low - p[0] * out[0] - p[1] * out[1], begun = was[0] * whole;
        this.mesh.face(on.map((p): V => [...p, base + thick + foot * mass.rise + off(p) * steep]), on.map((p): U =>
          [p[1] * out[0] - p[0] * out[1], begun + off(p) * slant]), { ...how, out: [...out, 1] });
        was = step;
      }
      this.edged([[...a, base + thick], [...b, base + thick]].map(p => p as unknown as V), how);
    }
  }
  // Round about the middle: how much of the outline is left, at how much of the height.
  private turned(mass: CityMass, base: number, rings: readonly U[], how: Omit<How, 'out'>): void {
    const line = Flat.grown(mass.outline, mass.roof === 'dome' ? 0 : CityRoofs.eaves), middle = Flat.middle(line);
    const ring = ([part, up]: U): V[] => line.map(([x, y]) => [middle[0] + (x - middle[0]) * part,
      middle[1] + (y - middle[1]) * part, base + up * mass.rise]);
    const wide = Math.sqrt(Math.abs(Flat.round(line)) / 2), round = line.length > 7;
    let up = 0;
    for (const [k, next] of rings.slice(1).entries()) {
      const was = rings[k]!, [low, high] = [ring(was), ring(next)], slope = Math.hypot((was[0] - next[0]) * wide / 1.9, (next[1] - was[1]) * mass.rise);
      for (const { a, b, out, long } of Flat.sides(line)) {
        const [i, j] = [line.findIndex(p => p[0] === a[0] && p[1] === a[1]), line.findIndex(p => p[0] === b[0] && p[1] === b[1])];
        const corners = next[0] > 1e-4 ? [low[i]!, low[j]!, high[j]!, high[i]!] : [low[i]!, low[j]!, high[i]!];
        const at: U[] = [[-long * was[0] / 2, up], [long * was[0] / 2, up], [next[0] > 1e-4 ? long * next[0] / 2 : 0, up + slope],
          [-long * next[0] / 2, up + slope]], lean = (was[0] - next[0]) * wide / 1.9, rise = (next[1] - was[1]) * mass.rise;
        const turn = ([x, y]: V): V => CityRoofs.unit([(x - middle[0]) * rise, (y - middle[1]) * rise, lean * Math.hypot(x - middle[0], y - middle[1])]);
        const smooth = round ? corners.map((c, n) => turn(n < 2 || next[0] > 1e-4 ? c : [(low[i]![0] + low[j]![0]) / 2, (low[i]![1] + low[j]![1]) / 2, 0])) : undefined;
        this.mesh.face(corners, at, { ...how, out: [...out, 0.3], smooth });
      }
      up += slope;
    }
    if (mass.roof !== 'dome') { this.edged(line.map(([x, y]): V => [x, y, base + 0.02]), how); }
  }
  private static unit([x, y, z]: V): V { const long = Math.hypot(x, y, z) || 1; return [x / long, y / long, z / long]; }
}
