import type { Point } from 'kyr-cartographer';
import { ForestGround } from './forest-ground';

// One of the five countries that the road goes through: its name, from which row of squares to which it lies, and how
// far on the day is at its middle, where 0 is sunrise and 1 is sunset.
export interface Country { id: string; name: string; from: number; to: number; day: number }
// A tree: where its middle is, how thick it is at its foot, from the middle, and of what kind.
export type Trunk = readonly [x: number, y: number, thick: number, kind: 'oak' | 'beech' | 'pine' | 'thorn'];

// The road from Wending Cross to Dun Rierdan, through the forest (DR-757, OR-14429), in squares from its north-west
// corner. It goes from west to east. How high the ground is anywhere is asked of ForestGround.
export class ForestPlan {
  static readonly size: Point = [420, 76];
  static readonly countries: readonly Country[] = [
    { id: 'fields', name: 'The hedged fields', from: 0, to: 84, day: 0.12 },
    { id: 'beeches', name: 'The beech wood', from: 84, to: 202, day: 0.34 },
    { id: 'ravine', name: 'The ravine', from: 202, to: 252, day: 0.52 },
    { id: 'pines', name: 'The pines on the height', from: 252, to: 336, day: 0.72 },
    { id: 'heath', name: 'The heath', from: 336, to: 420, day: 0.94 }];
  static country(x: number): Country { return this.countries.find(c => x < c.to) ?? this.countries.at(-1)!; }
  // Of each country so many trees are tried for, so far apart; of which kind; and how thick they are.
  private static readonly sown = { fields: [60, 9, 'oak', 0.4, 0.6], beeches: [900, 4.6, 'beech', 0.45, 0.85],
    ravine: [120, 4.4, 'beech', 0.35, 0.6], pines: [700, 4, 'pine', 0.28, 0.5], heath: [90, 11, 'thorn', 0.2, 0.35],
  } as const;
  // Three beeches so old that their roots go over the road and under it, and the pine that one looks out beside.
  static readonly great: readonly Trunk[] = [[113, 30.5, 1.7, 'beech'], [141, 47.5, 2, 'beech'], [172, 29.5, 1.8,
    'beech'],
    [321, 20.5, 1.1, 'pine']];
  // The hedges of the fields, each by its line: along the road on both sides, with a gate left open in each, and off
  // from
  // it between one field and the next.
  static readonly hedges: readonly (readonly Point[])[] = [[[1, 29.5], [20, 31.5], [33, 34.6]], [[37, 35.6], [44, 37.4],
    [66, 35.4], [80, 32]], [[1, 38.5], [20, 40.6], [44, 46.6], [52, 46.2]], [[56, 45.8], [66, 44.8], [80, 41.4]],
    [[30, 2], [27, 18], [28, 33.2]], [[58, 2], [61, 20], [60, 36]], [[24, 42], [21, 58], [22, 74]],
    [[62, 45.3], [66, 60], [64, 74]]];
  // The two fields by the village, which their hedges go all about: nobody has anything to seek there.
  private static readonly closed = [[0, 0, 27, 31], [0, 40, 21.5, 36]] as const;
  private static had?: readonly Trunk[];
  static get trunks(): readonly Trunk[] { return this.had ??= [...this.great, ...this.sow()]; }
  private static sow(): Trunk[] {
    const all: Trunk[] = [], { chance } = this, [wide, tall] = this.size;
    for (const { id, from, to } of this.countries) {
      const [many, apart, kind, least, most] = this.sown[id as keyof typeof this.sown];
      for (let i = 0; i < many; i++) {
        const [x, y] = [from + chance(i, from) * (to - from), chance(i, from + 1) * tall] as const;
        const thick = least + (most - least) * chance(i, from + 2);
        const clear = x > 2 && x < wide - 2 && ForestGround.clear(x, y) > (id === 'fields' ? 3.6 : 1.3) + thick;
        const stands = clear && [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) =>
          this.walked(x + a! * (thick + 0.7), y + b! * (thick + 0.7)));
        if (stands && [...this.great, ...all].every(([a, b, t]) =>
          Math.hypot(a - x, b - y) > apart + t)) { all.push([x, y, thick, kind]); }
      }
    }
    return all;
  }
  // The same number for the same two, from 0 to 1.
  private static chance(this: void, a: number, b: number): number {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  // Whether somebody walks there: nowhere too steep, nor in the water, nor through a hedge. What stands there
  // is in the record by itself.
  static walked(x: number, y: number): boolean {
    const [wide, tall] = this.size;
    if (this.closed.some(([l, t, w, h]) => x > l && y > t && x < l + w && y < t + h)) { return false; }
    const { from, to, half } = ForestGround.bridge, aside = Math.abs(y - 27);
    // Its walls go on a little past it at both ends.
    if (x > from - 1.6 && x < to + 1.7 && aside > half - 0.5 && aside < half + 1.2) { return false; }
    if (ForestGround.decked(x, y, 1.6)) { return ForestGround.decked(x, y, -0.2); }
    // The King's Road goes on out of it to the last.
    const last = x > ForestGround.kings && x < ForestGround.kings + 4 ? 1 : 2;
    return x > 1 && y > 2 && x < wide - 1 && y < tall - last && ForestGround.slope(x, y) < ForestGround.steep
      && !ForestGround.wet(x, y) && !this.hedges.some(h => ForestGround.far(h, x, y) < 0.8);
  }
}
