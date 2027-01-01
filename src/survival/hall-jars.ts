import { HallDraws } from './hall-draws';
import { HallSpace } from './hall-space';
import type { Ground, Happening, Place, Poured } from './hall-types';

// The tall jars that stand by the walls of a hall (DR-729), until somebody is thrown against one, or fire or a club
// comes down by it. They are by the wall, out of the way of whoever walks, and nobody is stopped by one. Where they
// stand is by the key alone, so that the same run breaks the same of them.
export class HallJars {
  static readonly round = 0.22;
  // How many of them have oil in them; and what one of those spills, which lies there and burns as any oil does.
  private static readonly oil = 0.4;
  static readonly spills: Omit<Poured, 'at'> = { far: 1.9, lasts: 12, coat: { of: 'oiled', laid: 2, from: 'jar' } };
  // How many there are at the most, and of how many places asked for; how far from one another, and how
  // near and how far from where whoever plays begins.
  private static readonly all = { most: 70, asks: 500, apart: 2, clear: 3, about: 34 } as const;
  private static readonly ways: readonly Place[] = [[1, 0], [-1, 0], [0, -1]];
  readonly standing = new Map<number, Place>();
  private readonly oils = new Set<number>();
  private told = false;
  constructor(key: string, private readonly ground: Ground, start: Place) {
    const draws = new HallDraws(`${key}:jars`), { most, asks, apart, clear, about } = HallJars.all;
    const size = ground.size ?? [0, 0];
    const places: Place[] = [];
    for (let i = 0; i < asks && places.length < most; i++) {
      const at = [0, 1].map(k => Math.max(0, Math.min(size[k]!, start[k]! + (draws.of(k, i) * 2 - 1) * about))) as
        [number, number];
      const side = HallJars.ways[i % 3]!;
      const by = this.beside(at, side);
      if (!by || HallSpace.far(by, start) < clear || places.some(p => HallSpace.far(p, by) < apart)) { continue; }
      places.push(by);
      // Some by twos.
      const next: Place = [by[0] + side[1] * 0.5, by[1] + Math.abs(side[0]) * 0.5];
      if (draws.of('two', i) < 0.5 && this.fits(next)) { places.push(next); }
    }
    for (const [n, at] of places.entries()) {
      this.standing.set(n + 1, at);
      if (draws.of('oil', n) < HallJars.oil) { this.oils.add(n + 1); }
    }
  }
  private fits(at: Place): boolean { return HallSpace.far(this.ground.stood(at, HallJars.round), at) < 0.02; }
  // From a place on along one side, until a wall is there: behind whoever looks on none is looked for, as it would
  // hide what stands by it.
  private beside(at: Place, [x, y]: Place): Place | undefined {
    if (!this.fits(at)) { return undefined; }
    for (let far = 0.1; far < 6; far += 0.1) {
      if (this.fits([at[0] + x * far, at[1] + y * far])) { continue; }
      const by: Place = [at[0] + x * (far - 0.25), at[1] + y * (far - 0.25)], [wide, tall] = this.ground.size ?? [0, 0];
      // With room before it, or it stands within a wall.
      const before: Place = [by[0] - x * 1.2, by[1] - y * 1.2];
      const stands = far > 0.3 && by[0] > 0 && by[1] > 0 && by[0] < wide && by[1] < tall;
      return stands && this.fits(before) && this.ground.clear(by, before) ? by : undefined;
    }
    return undefined;
  }
  private holds(jar: number): { oil?: true } { return this.oils.has(jar) ? { oil: true } : {}; }
  // Where they all are, once.
  tells(say: (what: Happening) => void): void {
    if (this.told) { return; }
    this.told = true;
    if (this.standing.size) { say({ kind: 'jars', all: [...this.standing].map(([jar, at]) => ({ jar, at, ...this.holds(jar) })) }); }
  }
  // All are broken that are so near to a place. way: which way what comes there goes, if it goes one way and not out
  // from there.
  breaks([x, y]: Place, far: number, say: (what: Happening) => void, way?: Place): void {
    const near = far + HallJars.round;
    for (const [jar, at] of this.standing) {
      // Most are nowhere near, and this is asked at each step of each who flies.
      if (Math.abs(at[0] - x) > near || Math.abs(at[1] - y) > near) { continue; }
      const off = HallSpace.far([x, y], at);
      if (off > near || !this.ground.clear([x, y], at)) { continue; }
      this.standing.delete(jar);
      say({ kind: 'shatters', jar, at, ...this.holds(jar), way: way ?? (off ? [(at[0] - x) / off, (at[1] - y) / off] : [0, 1]) });
    }
  }
}
