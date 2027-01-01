import type { CityBuilding, CityMass } from 'kyr-cartographer';
import type { Point } from 'kyr-cartographer';
import { CityRoofs } from './city-roofs';
import type { CityLand } from './city-land';
import type { CityMesh, How, U, V } from './city-mesh';
import { CityStuffs } from './city-stuffs';
import { Flat } from './flat';

type Of = Omit<How, 'out' | 'stuff'>;

// A building as it is told, mass by mass: its walls, what holds them up, its roofs, its doors and its chimneys.
export class CityBuilt {
  private readonly roofs: CityRoofs;
  // How far the lowest walls go on under the ground, so that none hangs in the air over a slope.
  private static readonly under = 3;
  constructor(private readonly mesh: CityMesh, private readonly land: CityLand) { this.roofs = new CityRoofs(mesh); }
  // The height everything of it is told from: the ground about the middle of its first mass.
  static level({ masses }: CityBuilding, land: CityLand): number { return land.high(Flat.middle(masses[0]!.outline)); }
  // own: a number by which it is not its neighbour; thing: what it is called by the card.
  draw(building: CityBuilding, own: number, thing: number): void {
    const level = CityBuilt.level(building, this.land);
    for (const [n, mass] of building.masses.entries()) {
      const how = { own: (own + n * 37) & 255, thing };
      this.walls(mass, level, { ...how, windows: CityStuffs.window(mass.windows), storeys: Math.max(1, mass.storeys) });
      this.roofs.on(mass, level + mass.foot + mass.high, how);
      if (mass.buttressed) { this.held(mass, level, how); }
    }
    for (const { at } of building.doors) { this.door(at, building.masses, { own, thing }); }
    for (const { at, high } of building.chimneys) { this.chimney(at, [level, high], { own, thing }); }
  }
  // Each wall; under a gable it goes up to the roof.
  private walls(mass: CityMass, level: number, how: Of): void {
    const { outline, high, rise, roof } = mass, foot = level + mass.foot, top = foot + high;
    const low = mass.foot < 0.1 ? CityBuilt.under : 0, stuff = CityStuffs.of(mass.walls), ridge = CityRoofs.ridge(mass);
    const gable = roof === 'gable' || (roof === 'hip' || roof === 'mansard') && !Flat.bulges(outline);
    const over = ([x, y]: Point): number => gable
      ? rise * (1 - Math.abs(x * ridge.across[0] + y * ridge.across[1] - ridge.middle) / ridge.half) : 0;
    for (const { a, b, out, long } of Flat.sides(outline)) {
      const [p, q] = [a, b].map(s => s[0] * ridge.across[0] + s[1] * ridge.across[1] - ridge.middle) as [number, number];
      const over_ = gable && p * q < -1e-3 ? p / (p - q) : undefined, size: U = [long, high];
      const on = { ...how, stuff, size, out: [...out, 0] as const };
      this.mesh.face([[...a, foot - low], [...b, foot - low], [...b, top], [...a, top]],
        [[0, -low], [long, -low], [long, high], [0, high]], on);
      const mid: Point | undefined = over_ === undefined ? undefined : [a[0] + (b[0] - a[0]) * over_, a[1] + (b[1] - a[1]) * over_];
      const line = [[a, 0] as const, ...mid ? [[mid, over_! * long] as const] : [], [b, long] as const];
      const up = line.filter(([s]) => over(s) > 0.02);
      if (up.length) {
        this.mesh.face([[...a, top], [...b, top], ...up.toReversed().map(([s]): V => [...s, top + over(s)])],
          [[0, high], [long, high], ...up.toReversed().map(([s, u]): U => [u, high + over(s)])], on);
      }
    }
  }
  // Piers against its longer walls, stepped in as they rise, and drawn up over the eaves to a point.
  private held({ outline, foot, high, walls }: CityMass, level: number, how: Of): void {
    const stone = { ...how, stuff: CityStuffs.of(walls), windows: 0 };
    for (const { a, b, out, long } of Flat.sides(outline)) {
      const many = Math.floor(long / 3.4), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long] as const;
      for (let i = 0; many > 1 && i <= many; i++) {
        const at = i / many * long, [x, y] = [a[0] + u[0] * at, a[1] + u[1] * at], base = level + foot;
        for (const [deep, from, to] of [[1.5, -2, 0.55], [0.95, 0.55, 1]] as const) {
          const on = [[-0.42, -0.1], [0.42, -0.1], [0.42, deep], [-0.42, deep]].map(([s, t]): Point =>
            [x + u[0] * s! + out[0] * t!, y + u[1] * s! + out[1] * t!]);
          this.roofs.slab(on, [base + (from < 0 ? from : from * high), base + to * high], stone);
        }
        this.point([x + out[0] * 0.5, y + out[1] * 0.5], [base + high, base + high + 2.6], stone);
      }
    }
  }
  private point([x, y]: Point, [foot, top]: U, how: Omit<How, 'out'>): void {
    const on: Point[] = [[x - 0.36, y - 0.36], [x + 0.36, y - 0.36], [x + 0.36, y + 0.36], [x - 0.36, y + 0.36]];
    for (const { a, b, out } of Flat.sides(on)) {
      this.mesh.face([[...a, foot], [...b, foot], [x, y, top]], [[0, 0], [0.7, 0], [0.35, top - foot]], { ...how, out: [...out, 0.2] });
    }
  }
  // On the wall it is nearest to, from the ground at its foot.
  private door(at: Point, masses: readonly CityMass[], how: Of): void {
    let best: { off: number; x: Point; u: Point; out: Point } | undefined;
    for (const { a, b, out, long } of masses.filter(m => m.foot < 0.5).flatMap(m => Flat.sides(m.outline))) {
      const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long] as const;
      const t = Math.max(0.6, Math.min(long - 0.6, (at[0] - a[0]) * u[0] + (at[1] - a[1]) * u[1]));
      const x = [a[0] + u[0] * t, a[1] + u[1] * t] as const, off = Math.hypot(at[0] - x[0], at[1] - x[1]);
      if (!best || off < best.off) { best = { off, x, u, out }; }
    }
    if (!best) { return; }
    const { x, u, out } = best, foot = this.land.high(x) - 0.1, half = 0.62, high = 2;
    const [l, r] = [-half, half].map((t): Point => [x[0] + u[0] * t + out[0] * 0.05, x[1] + u[1] * t + out[1] * 0.05]) as [Point, Point];
    this.mesh.face([[...l, foot], [...r, foot], [...r, foot + high], [...l, foot + high]], [[0, 0], [half * 2, 0], [half * 2, high],
      [0, high]], { ...how, stuff: CityStuffs.of('boards'), windows: CityStuffs.window('door'), size: [half * 2, high],
      out: [...out, 0] });
  }
  // high: how far its top is above the ground.
  private chimney([x, y]: Point, [level, high]: U, how: Of): void {
    const on = (half: number): Point[] => [[x - half * 1.3, y - half], [x + half * 1.3, y - half], [x + half * 1.3, y + half],
      [x - half * 1.3, y + half]], stuff = CityStuffs.of('brick'), top = level + high;
    this.roofs.slab(on(0.34), [top - Math.min(high, 4), top], { ...how, stuff });
    this.roofs.slab(on(0.43), [top - 0.3, top - 0.12], { ...how, stuff });
  }
}
