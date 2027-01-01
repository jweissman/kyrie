import type { Point } from 'kyr-cartographer';
import type { Faces, How, U, V } from './built-mesh';
import { BuiltRoofs } from './built-roofs';
import { BuiltStuffs } from './built-stuffs';
import type { BuiltMass } from './built-types';
import { Flat } from './flat';

type Of = Omit<How, 'out' | 'stuff'>;

// The walls of one mass, so much of their height at a time, for whoever draws a town storey by storey; its doors; and
// its chimneys.
export class BuiltWalls {
  private readonly roofs: BuiltRoofs;
  constructor(private readonly mesh: Faces) { this.roofs = new BuiltRoofs(mesh); }
  // Each wall, from one height to another; and with the last of it, under a gable, as far up as the roof.
  of(mass: BuiltMass, [low, high]: U, how: Of): void {
    const { outline, foot } = mass, top = foot + mass.high, [from, to] = [Math.max(low, foot), Math.min(high, top)];
    const on = { ...how, stuff: BuiltStuffs.of(mass.walls), windows: BuiltStuffs.window(mass.windows),
      storeys: Math.max(1, mass.storeys) };
    for (const { a, b, out, long } of Flat.sides(outline)) {
      const of = { ...on, size: [long, mass.high] as const, out: [...out, 0] as const };
      if (to > from) {
        this.mesh.face([[...a, from], [...b, from], [...b, to], [...a, to]], [[0, from - foot], [long, from - foot],
          [long, to - foot], [0, to - foot]], of);
      }
      if (high >= top) { this.gabled(mass, { a, b, long }, of); }
    }
  }
  private gabled(mass: BuiltMass, { a, b, long }: { a: Point; b: Point; long: number }, how: How): void {
    const { outline, high, rise, roof, foot } = mass, top = foot + high;
    const { across, middle, half } = BuiltRoofs.ridge(mass);
    if (roof !== 'gable' && (roof !== 'hip' || Flat.bulges(outline))) { return; }
    const [p, q] = [a, b].map(s => BuiltRoofs.off(s, across, middle)) as [number, number];
    const line: [Point, number][] = [[a, 0], [b, long]], part = p / (p - q);
    if (p * q < -1e-3) { line.splice(1, 0, [[a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part], part * long]); }
    const up = line.map(([s, u]) => [s, u, rise * (1 - Math.abs(BuiltRoofs.off(s, across, middle)) / half)] as const)
      .filter(([, , r]) => r > 0.02).reverse();
    if (!up.length) { return; }
    this.mesh.face([[...a, top], [...b, top], ...up.map(([s, , r]): V => [...s, top + r])],
      [[0, high], [long, high], ...up.map(([, u, r]): U => [u, high + r])], how);
  }
  // On the wall it is nearest to, its foot at a height.
  door(at: Point, { outline }: Pick<BuiltMass, 'outline'>, foot: number, how: Of): void {
    const all = Flat.sides(outline).map(({ a, b, out, long }) => {
      const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long] as const;
      const t = Math.max(0.6, Math.min(long - 0.6, (at[0] - a[0]) * u[0] + (at[1] - a[1]) * u[1]));
      const x = [a[0] + u[0] * t, a[1] + u[1] * t] as const;
      return { x, u, out, off: Math.hypot(at[0] - x[0], at[1] - x[1]) };
    }), { x, u, out } = all.reduce((a, b) => (b.off < a.off ? b : a)), half = 0.44, high = 1.62;
    const [l, r] = [-half, half].map((t): Point =>
      [x[0] + u[0] * t + out[0] * 0.04, x[1] + u[1] * t + out[1] * 0.04]) as [Point, Point];
    this.mesh.face([[...l, foot], [...r, foot], [...r, foot + high], [...l, foot + high]], [[0, 0], [half * 2, 0],
      [half * 2, high], [0, high]], { ...how, stuff: BuiltStuffs.of('boards'), windows: BuiltStuffs.window('door'),
      size: [half * 2, high], out: [...out, 0] });
  }
  chimney(at: Point, [foot, top]: U, how: Of): void {
    const of = { ...how, stuff: BuiltStuffs.of('brick') };
    this.roofs.slab(BuiltWalls.about(at, 0.3), [foot, top], of);
    this.roofs.slab(BuiltWalls.about(at, 0.38), [top - 0.28, top - 0.1], of);
  }
  private static about([x, y]: Point, half: number): Point[] {
    return [[-1.3, -1], [1.3, -1], [1.3, 1], [-1.3, 1]].map(([a, b]) => [x + half * a!, y + half * b!]);
  }
}
