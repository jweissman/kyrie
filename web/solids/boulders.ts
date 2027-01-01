import { SolidChance } from './solid-chance';
import { SquaredBody } from './solid-body';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

// Where a face of living rock is: from the west to the east, from its foot to its top, and at which row; cleft: where
// water has cut it back; gaps: where something is cut through it, by which it stands out no further than its own row.
export interface Crag { across: U; high: U; row: number; cleft?: number; whole?: boolean; gaps?: readonly number[] }

// Living rock, and what has broken off it.
export class Boulders {
  constructor(private readonly of: Solids) {}
  // Nearly as it broke, with its corners gone.
  block([x, y, z]: V, [a, b, c]: V, lean = 0, shade = 1): void {
    const { of, of: { chance: r } } = this, seed = r.next() * 90;
    of.hung({ many: a < 0.6 ? [10, 6] : [14, 8], stuff: 'rock', shade: shade * r.of(0.8, 1.15), about: Boulders.within.bind(undefined, [x, y, z]),
      at: Boulders.broken.bind(undefined, [x, y, z], [a, b, c, lean, seed]) });
    of.bodies.push(new SquaredBody([x, y, z], [a * 0.75, b * 0.75, c * 0.8], Ways.plain));
  }
  private static within(this: void, at: V): V { return at; }
  // Between a ball and a box, and uneven.
  private static broken(this: void, [x, y, z]: V, [a, b, c, lean, seed]: readonly [...V, number, number],
    across: number, down: number): V {
    const turn = across * 2 * Math.PI, high = (0.5 - down) * Math.PI, { noise } = SolidChance;
    const way: V = [Math.cos(turn) * Math.cos(high), Math.sin(turn) * Math.cos(high), Math.sin(high)];
    const square = 1 / Math.max(Math.abs(way[0]), Math.abs(way[1]), Math.abs(way[2])) ** 0.4;
    const out = square * (1 + 0.32 * noise(way[0] * 1.3 + seed, way[1] * 1.3, way[2] * 1.3)
      + 0.07 * noise(way[0] * 4 + seed, way[1] * 4, way[2] * 4));
    return [x + way[0] * out * a + lean * way[2] * c, y + way[1] * out * b, z + way[2] * out * c];
  }
  // In beds that stand out and go back, and split from the top to the bottom.
  crag(crag: Crag): void {
    const { across: [a, b], high: [foot, top], row } = crag, { of } = this;
    of.hung({ many: [Math.ceil((b - a) * 3.2), Math.ceil((top - foot) * 3.8)], at: Boulders.face.bind(undefined, crag),
      out: [0, 1, 0], stuff: 'rock', ...crag.whole && { whole: true } });
    of.bodies.push(new SquaredBody([(a + b) / 2, row - 0.9, (foot + top) / 2], [(b - a) / 2, 0.6, (top - foot) / 2],
      Ways.plain));
  }
  private static face(this: void, { across: [from, to], high: [foot, top], row, cleft, gaps = [] }: Crag, a: number,
    b: number): V {
    const { noise } = SolidChance, x = from + (to - from) * a, z = top - (top - foot) * b;
    const bed = (z + 0.9 * noise(x * 0.16, 4, 1) + 0.03 * x) / 1.15, part = bed - Math.floor(bed),
      nth = Math.floor(bed);
    const step = 0.42 * noise(nth * 7.3, x * 0.34, 2) + 0.25 * noise(nth * 3.1, x * 1.1, 6);
    const rim = -0.3 * (1 - Math.min(1, part * 5)) - 0.2 * part * part, lump = 0.55 * noise(x * 0.22, z * 0.14, 9);
    const split = -0.55 * Math.max(0, 1 - Math.abs(noise(x * 0.42, z * 0.09, 14)) * 5), fine = 0.1 * noise(x * 2.3,
      z * 2.3, 3);
    const cut = cleft === undefined ? 0 : -0.5 * Math.max(0, 1 - ((x - cleft) / 1.8) ** 2);
    // It is fixed where the ground over it ends, and freer under that.
    const free = Math.min(1, 0.25 + (top - z) * 0.9);
    const by = gaps.reduce((n, gap) => Math.min(n, Math.abs(x - gap) / 1.5), 1), out = (step + rim + lump + split)
      * free;
    return [x, row + Math.min(out, out * by * by - 0.1 * (1 - by)) + fine * by + cut, z];
  }
}
