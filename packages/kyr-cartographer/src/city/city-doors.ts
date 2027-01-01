import type { Point } from '../plan-types';
import type { City, CityWay } from './city-types';

// Which way each door is on: the nearest to it of those that are gone along on the ground.
export class CityDoors {
  private static readonly each = 40;
  private readonly by = new Map<string, { a: Point; b: Point; way: CityWay }[]>();
  constructor(ways: readonly CityWay[]) {
    for (const way of ways) {
      if (way.kind === 'wall-walk') { continue; }
      for (const [i, a] of way.line.entries()) {
        const b = way.line[i + 1];
        if (!b) { continue; }
        const reach = way.wide / 2 + 12, [l, t] = [Math.min(a[0], b[0]) - reach, Math.min(a[1], b[1]) - reach].map(n =>
          Math.floor(n / CityDoors.each)), [r, u] = [Math.max(a[0], b[0]) + reach, Math.max(a[1], b[1]) + reach].map(n =>
          Math.floor(n / CityDoors.each));
        for (let y = t!; y <= u!; y++) {
          for (let x = l!; x <= r!; x++) { this.by.set(`${x} ${y}`, [...this.by.get(`${x} ${y}`) ?? [], { a, b, way }]); }
        }
      }
    }
  }
  static led(made: Pick<City, 'ways'> & { buildings: City['buildings'][number][] }): void {
    const doors = new CityDoors(made.ways);
    made.buildings = made.buildings.map(one => ({ ...one, doors: one.doors.map(({ at }) => ({ at, to: doors.to(at)?.id ?? '' })) }));
  }
  to(at: Point): CityWay | undefined {
    let best: CityWay | undefined, least = 24;
    for (const { a, b, way } of this.by.get(`${Math.floor(at[0] / CityDoors.each)} ${Math.floor(at[1] / CityDoors.each)}`) ?? []) {
      const far = CityDoors.far(at, a, b) - way.wide / 2;
      if (far < least) { [best, least] = [way, far]; }
    }
    return best;
  }
  static far([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
    const [dx, dy] = [bx - ax, by - ay], t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + dx * t - x, ay + dy * t - y);
  }
}
