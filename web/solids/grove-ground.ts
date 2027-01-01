import { grove, type Terrace } from './grove-measures';
import { SolidChance } from './solid-chance';
import { SquaredBody } from './solid-body';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

type Plot = readonly [number, number, number, number];

// What lies underfoot on each terrace of the grove: one piece of ground, which goes down into the pool there and along
// what leaves it, and the water, level, wherever it does; the stones of the paths, and the slabs over the water.
export class GroveGround {
  // Which way one goes on each: a path, by where it bends, and how wide apart its stones are set.
  private static readonly paths: readonly { up: number; along: readonly U[]; stair?: 0 | 1 }[] = [
    { up: 0, along: [[15.6, 23.45], [12, 23.3], [7.6, 23.5], [3.6, 23.3], [-0.6, 23.6]] },
      { up: 0, along: [[20.3, 23.45],
      [25, 23.6]] },
    { up: 0, along: [[2, 19.3], [2.1, 20.8], [2.9, 22.3], [4.2, 23.1]], stair: 1 }, { up: 0, along: [[7.9, 23.2],
      [8.3, 21.4], [7.7, 19.2], [7.9, 16.6], [8.9, 14.4], [10.6, 13.7]] },
    { up: 0, along: [[18, 13.3], [17, 13.9], [15.4, 13.7], [10.6, 13.7]], stair: 1 }, { up: 0, along: [[18.7, 14.4],
      [19.3, 15], [20.1, 17], [19.9, 20], [20.6, 23.1]] },
    { up: 3.4, along: [[2, 13.8], [2.3, 12.9], [3.6, 12.3], [5.4, 12.2]], stair: 1 }, { up: 3.4, along: [[5.5, 7.3],
      [5.4, 8.6], [5.9, 10.4], [7.4, 12.1]], stair: 1 },
    { up: 3.4, along: [[11.4, 12.85], [9.4, 12.5], [7.4, 12.1], [5.4, 12.2], [2.4, 11.2], [-0.6, 10.5]] },
    { up: 3.4, along: [[18, 8.7], [17.2, 7.9], [16.3, 8.4], [16.2, 10], [15.6, 12], [14.5, 12.8]], stair: 1 },
      { up: 3.4, along: [[19, 7.3], [18.2, 8.2]], stair: 1 },
    { up: 6.8, along: [[5.5, 2.7], [7.2, 3], [8.6, 4.4], [10.4, 5.3], [11.8, 5.45]], stair: 1 },
      { up: 6.8, along: [[19, 3.7], [17.6, 3.6], [16.4, 4.8], [14.7, 5.4]], stair: 1 }];
  constructor(private readonly of: Solids) {}
  put(): void {
    for (const terrace of grove.terraces) { this.lies(terrace); }
    for (const path of GroveGround.paths) { this.stones(path); }
    this.bench([11.6, 21.85]);
    for (const [x, y, z, a, b] of [[12.9, 12.85, 3.4, 1.45, 0.62], [13.2, 5.4, 6.8, 1.3, 0.6]] as const) {
      this.of.piece({ at: [x, y, z + 0.02], half: [a, b, 0.13], stuff: 'paving', round: 0.06, rough: 0.03, fine: 0.6,
        shade: 0.95 });
    }
  }
  // By the lowest pool, of two stones and a board, for whoever sits there.
  private bench([x, y]: U): void {
    const { of } = this, look = { stuff: 'paving', round: 0.05, rough: 0.03, fine: 1 } as const;
    for (const side of [-1, 1]) { of.piece({ at: [x + side * 0.68, y, 0.16], half: [0.14, 0.22, 0.24], ...look }); }
    for (const by of [-0.14, 0.14]) {
      of.beam([x - 0.98, y + by, 0.44], [x + 0.98, y + by, 0.44], [0.25, 0.09], { stuff: 'wood', round: 0.03 });
    }
  }
  private lies(terrace: Terrace): void {
    const { of } = this, { up, ground } = terrace;
    for (const [l, t, w, h] of ground.flatMap(GroveGround.parts)) {
      // What is past the hedges is seen between trees alone.
      const each = l < -4 || l >= 25 ? 0.9 : 2.7;
      of.hung({ many: [Math.ceil(w * each), Math.ceil(h * each)], at: GroveGround.lie.bind(undefined, terrace,
        [l, t, w, h]),
        out: [0, 0, 1],
        worn: GroveGround.worn.bind(undefined, terrace), stuff: 'grass',
        // It is opened about nobody, but where one goes under it.
        ...(up > 5 || l + w <= 3 || l >= 19 || t + h <= grove.hollow.back) && { whole: true } });
      of.bodies.push(new SquaredBody([l + w / 2, t + h / 2, up - 0.75], [w / 2, h / 2, 0.25], Ways.plain));
    }
  }
  private static parts(this: void, [l, t, w, h]: Plot): Plot[] {
    const at = [l, ...[-4, 25].filter(x => x > l && x < l + w), l + w];
    return at.slice(0, -1).map((x, i): Plot => [x, t, at[i + 1]! - x, h]);
  }
  // How deep the water has cut, at a place: 0 where it has not, and 1 in the middle of it.
  static cut({ pool: [px, py, w, h], runs, up }: Terrace, x: number, y: number): number {
    const { noise } = SolidChance, ragged = 0.16 * noise(x * 0.9, y * 0.9, 5 + up) + 0.07 * noise(x * 2.6, y * 2.6, 8);
    const near = runs.slice(0, -1).reduce((least, [c, d], i) => {
      const [e, f] = runs[i + 1]!, t = ((x - c) * (e - c) + (y - d) * (f - d)) / ((e - c) ** 2 + (f - d) ** 2),
        s = Math.max(0, Math.min(1, t));
      return Math.min(least, Math.hypot(x - c - (e - c) * s, y - d - (f - d) * s));
    }, 99);
    return Math.max((1 - Math.hypot((x - px) / w, (y - py) / h)) * 1.9, ((up ? 0.85 : 0.78) - near) * 1.1) + ragged;
  }
  private static lie(this: void, terrace: Terrace, [l, t, w, h]: readonly [number, number, number, number], a: number,
    b: number): V {
    const { noise } = SolidChance, x = l + w * a, y = t + h * b, { up, lip } = terrace;
    // At its edge it bends over the rock, here more and there less.
    const rim = Math.max(0, 1 - (lip - y) / 0.55), over = rim * rim * (1 - GroveGround.sunk(terrace, x, y));
    return [x, y + over * (0.3 + 0.34 * noise(x * 0.9, 3, up)), GroveGround.bed(terrace, x, y)
      - over * (0.34 + 0.3 * noise(x * 1.7, 8, up))];
  }
  // The banks are steep, so that there is either ground or water, with its bed well under it.
  private static sunk(terrace: Terrace, x: number, y: number): number {
    const part = Math.max(0, Math.min(1, (GroveGround.cut(terrace, x, y) + 0.12) / 0.42));
    return part * part * (3 - 2 * part);
  }
  // How high the ground is, whether under the water or not.
  static bed(terrace: Terrace, x: number, y: number): number {
    return terrace.up - terrace.deep * GroveGround.sunk(terrace, x, y) + 0.03 * SolidChance.noise(x * 0.7, y * 0.7, 1)
      - 0.02;
  }
  // One after another, as feet would take them, and closer together where a stair is.
  private stones({ up, along, stair }: (typeof GroveGround.paths)[number]): void {
    const { of, of: { chance: r } } = this;
    let left = 0.1, gone = 0, nth = 0;
    for (const [i, [a, b]] of along.slice(0, -1).entries()) {
      const [c, d] = along[i + 1]!, long = Math.hypot(c - a, d - b), [p, q] = [(c - a) / long, (d - b) / long];
      for (; left < long; nth++) {
        const near = stair && gone + left < 2.2, side = (nth % 2 ? 1 : -1) * r.of(0.04, 0.16), wide = r.of(0.36, 0.5),
          turn = r.of(-0.12, 0.12);
        const way: V = [p * Math.cos(turn) - q * Math.sin(turn), q * Math.cos(turn) + p * Math.sin(turn), 0];
        of.piece({ at: [a + p * left - q * side, b + q * left + p * side, up - 0.055 + r.of(-0.015, 0.005)],
          half: [near ? 0.25 : r.of(0.26, 0.36), wide, 0.1],
          ways: [way, [-way[1], way[0], 0], [0, 0, 1]], stuff: 'paving', round: 0.1, rough: 0.06, fine: 0.35, shade: r.of(0.62, 0.84) });
        left += near ? 0.56 : r.of(0.82, 0.98);
      }
      left -= long; gone += long;
    }
  }
  // Trodden on a path; and less than nothing on a bank and under water, where it is earth.
  private static worn(this: void, terrace: Terrace, x: number, y: number): number {
    const sunk = GroveGround.sunk(terrace, x, y);
    return sunk > 0.02 ? -sunk : Math.max(0, 1 - Math.max(0, GroveGround.off(terrace.up, x, y) - 0.12) / 0.62);
  }
  // How far a place is from the middle of any path on a terrace.
  static off(up: number, x: number, y: number): number {
    return this.paths.filter(p => p.up === up).flatMap(({ along }) => along.slice(0, -1).map(([a, b], i) => {
      const [c, d] = along[i + 1]!, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2
        + (d - b) ** 2)));
      return Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t);
    })).reduce((n, far) => Math.min(n, far), 99);
  }
}
