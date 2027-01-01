import { GroveGround } from './grove-ground';
import { grove, type Terrace } from './grove-measures';
import type { U, V } from './solid-types';
import type { Solids } from './solids';

type Plot = readonly [number, number, number, number];

// The water of the grove: on each terrace one level sheet, in oblongs that meet and never lie over one another, each
// told at every place how deep it is there. Stones go over the lowest stream, each of which gives a note.
export class GroveWater {
  // How deep it is where it is darkest.
  private static readonly deepest = 0.5;
  // So much added to the row that a sheet is fed at tells the card that it runs, and does not stand.
  static readonly runs = 100;
  // Where each stone is, and how large.
  static readonly stones: readonly V[] = [[16.35, 23.5, 0.36], [17.15, 23.3, 0.33], [17.95, 23.55, 0.37],
    [18.75, 23.35, 0.34], [19.55, 23.55, 0.36]];
  constructor(private readonly of: Solids) {}
  put(): void {
    for (const terrace of grove.terraces) {
      for (const [nth, plot] of GroveWater.plots(terrace).entries()) { this.sheet(terrace, plot, nth > 0); }
    }
    const { of, of: { chance: r } } = this;
    for (const [x, y, size] of GroveWater.stones) {
      of.turned([x, y, -0.5], [[size * 0.8, 0], [size, 0.3], [size * 1.02, 0.44], [size * 0.94, 0.52], [size * 0.7,
        0.555], [0, 0.56]], 'paving', { sides: 16, shade: r.of(0.95, 1.15) });
    }
  }
  // The pool, and then what runs out of it, from the row that the one ends at.
  static plots({ up, lip, pool: [x, y, a, b] }: Terrace): readonly Plot[] {
    const from = y + b - 0.25, foot = Math.min(lip + 0.15, 31);
    return [[x - a - 0.35, y - b - 0.35, 2 * a + (up ? 0.7 : 2.2), 2 * b + 0.1],
      up ? [x - 1.3, from, 2.6, foot - from] : [15, from, 5.8, foot - from]];
  }
  private sheet(terrace: Terrace, [l, t, w, h]: Plot, runs: boolean): void {
    const { up } = terrace, z = up + grove.water;
    this.of.hung({ many: [Math.ceil(w * 2.4), Math.ceil(h * 2.4)], out: [0, 0, 1], stuff: 'pool',
      at: GroveWater.level.bind(undefined, [l, t, w, h], runs && up > 0, z), worn: GroveWater.deep.bind(undefined,
        terrace, z),
      shade: (up ? up < 5 ? 7.2 : 1 : 15.4) + (runs ? GroveWater.runs : 0) });
  }
  // narrow: it goes together toward the lip that it falls from, where the ground beside it bends down.
  private static level(this: void, [l, t, w, h]: Plot, narrow: boolean, z: number, ...[a, b]: U): V {
    return [l + w * (0.5 + (a - 0.5) * (narrow ? 1 - 0.36 * Math.max(0, b - 0.7) / 0.3 : 1)), t + h * b, z];
  }
  private static deep(this: void, terrace: Terrace, z: number, x: number, y: number): number {
    return Math.max(0, Math.min(1, (z - GroveGround.bed(terrace, x, y)) / GroveWater.deepest));
  }
  // The way of whatever lies on it, from the spring to where it leaves the garden: each place, and how much of the
  // whole time has gone by there.
  static readonly course: readonly (readonly [...V, number])[] = [[13, 1.3, 6.8, 0], [13.5, 3, 6.8, 0.1], [13.1, 7.1,
    6.8, 0.21], [13.1, 7.75, 3.4, 0.235], [13.9, 9.4, 3.4, 0.35], [12.4, 10.8, 3.4, 0.44], [12.95, 15.2, 3.4, 0.56],
    [12.95, 16, 0, 0.585], [14.6, 17.8, 0, 0.7], [16.5, 19.5, 0, 0.78], [17.8, 22.7, 0, 0.87], [19.2, 30.4, 0, 1]];
  static get pools(): readonly number[] {
    return grove.terraces.flatMap(({ up, pool: [x, y, a] }) => [x, y, up + grove.water, a]);
  }
  static get way(): readonly number[] {
    return this.course.flatMap(([x, y, z, part]) => [x, y, z + grove.water + 0.03, part]);
  }
}
