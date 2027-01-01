import type { Chance } from '../chance';
import type { Point } from '../plan-types';
import type { CastleGiven, CityBook, QuarterPattern, Weights } from './city-book';
import { CityCells, type Cell } from './city-cells';
import type { CityLand } from './city-land';
import type { CityNet, Stretch } from './city-net';
import { CitySeeds, type CitySeats } from './city-seeds';
import type { City, Line } from './city-types';

// A city while it is made: its sheet cut into cells, what each of them is, and what has been put there so far.
export interface CityWork { chance: Chance; book: CityBook; castle: CastleGiven; land: CityLand; seats: CitySeats;
  cells: readonly Cell[]; net: CityNet; half: number; bank: number;
  // The quarter that each cell is of, by its name in the book; none for what is of the castle or of the close.
  of: string[];
  // The corners of the net where a road goes out through the wall, and the stretches that the great streets take.
  gates: string[]; main: Map<string, number>;
  made: { -readonly [K in keyof City]: City[K] extends readonly (infer T)[] ? T[] : City[K] } }

export class CityWorks {
  static walled({ cells, seats }: CityWork, n: number): boolean {
    return n >= 0 && (!!cells[n]!.seed.of || CitySeeds.out(seats, cells[n]!.seed.at) < 1);
  }
  static pattern({ book, of }: CityWork, n: number): QuarterPattern | undefined { return book.quarters[of[n] ?? '']; }
  // What a stretch of the net is: inside one of the great grounds, by the water, or a street between two cells.
  static inner({ cells }: CityWork, { between: [a, b] }: Stretch): boolean {
    return a >= 0 && b >= 0 && !!cells[a]!.seed.of && cells[a]!.seed.of === cells[b]!.seed.of;
  }
  static wall(work: CityWork, { between: [a, b] }: Stretch): boolean {
    return a >= 0 && b >= 0 && this.walled(work, a) !== this.walled(work, b);
  }
  // How wide a street is kept between two cells; none where there is no street.
  static wide(work: CityWork, one: Stretch): number {
    const { book: { land: { walls } } } = work;
    if (one.between.some(n => n < 0) || this.inner(work, one)) { return 0; }
    if (this.wall(work, one)) { return walls.thick + 9; }
    const all = one.between.map(n => this.pattern(work, n)?.street ?? 7);
    return Math.max(work.main.get(one.id) ?? 0, (all[0]! + all[1]!) / 2);
  }
  static pick<T extends string>(chance: Chance, about: string, from: Weights<T>): T {
    const all = Object.entries(from) as [T, number][];
    let at = chance.of(about) * all.reduce((sum, [, n]) => sum + n, 0);
    return (all.find(([, n]) => (at -= n) < 0) ?? all[0]!)[0];
  }
  static span(chance: Chance, about: string, [least, most]: readonly [number, number]): number {
    return least + (most - least) * chance.of(about);
  }
  static near(n: number): number { return Math.round(n * 10) / 10; }
  static round(line: Line): Point[] { return line.map(([x, y]) => [this.near(x), this.near(y)]); }
  // The outlines of a set of cells, each side of it kept by those on both sides of it; the longest of them first.
  static rim({ cells }: CityWork, has: (n: number) => boolean): { of: Point[]; ends: string[] }[] {
    const next = new Map<string, { to: string; at: Point }>(), out: { of: Point[]; ends: string[] }[] = [];
    for (const { n, of, beside, ends } of cells) {
      if (!has(n)) { continue; }
      for (const [i, at] of of.entries()) {
        const to = ends[(i + 1) % ends.length]!;
        if (ends[i] !== to && !(beside[i]! >= 0 && has(beside[i]!))) { next.set(ends[i]!, { to, at }); }
      }
    }
    while (next.size) {
      const loop = { of: [] as Point[], ends: [] as string[] };
      for (let end = [...next.keys()][0]!, one = next.get(end); one; one = next.get(end)) {
        loop.of.push(one.at); loop.ends.push(end); next.delete(end); end = one.to;
      }
      out.push(loop);
    }
    return out.sort((a, b) => b.of.length - a.of.length);
  }
  static readonly off = CityCells.edge;
}
