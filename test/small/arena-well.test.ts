import { describe, expect, test } from 'bun:test';
import type { Point, StructureMass } from 'kyr-cartographer';
import { ArenaEye } from '../../web/arenas/arena-eye';
import { ArenaLens } from '../../web/arenas/arena-lens';
import type { Arena } from '../../web/arenas/arena-types';
import { ArenaWell, type Opened } from '../../web/arenas/arena-well';

// Somebody in a street, with from one to four storeys over them, each a floor that covers all there is, and a tower
// before them and another behind (OR-14324).
class Under {
  static readonly size = [1622, 1138] as const;
  static readonly tower: StructureMass = { id: 'tower', from: 0, to: 14, roof: 'flat', stuff: 'stone',
    outline: [[10, 31], [50, 31], [50, 36], [10, 36]] };
  private static readonly masses = [Under.tower];
  private static readonly all = Array.from({ length: 5 }, (_, i) => ({ up: i * 4, arena: { pointed: [{ what: 'room',
    outline: [[-20, -20], [90, -20], [90, 80], [-20, 80]] }] } as unknown as Arena }));
  // So many storeys over them, by a lens that has them at some place of the view: each part of it from its middle.
  static lens(at: Point, scale: number, [a, b]: Point): ArenaLens {
    const lens = new ArenaLens(true), [wide, tall] = this.size;
    lens.of([-20, -20, 110, 100], [...this.size]);
    lens.stands([at[0] - a * (wide / 2 - 90) / scale, at[1] - b * (tall / 2 - 90) / scale], scale);
    return lens;
  }
  static opened(at: Point, many: number, lens: ArenaLens, well = new ArenaWell()): Opened {
    return well.next({ at, up: 0 }, { floors: this.all.slice(0, many + 1), masses: this.masses },
      { lens, size: this.size }, 16);
  }
  // How much of a place in the street is to be seen through every floor over it and a wall before it at any height.
  static shows(square: Point, many: number, lens: ArenaLens, opened: Opened): number {
    const on = lens.view(square);
    const floors = this.all.slice(1, many + 1).map(({ up }) => ArenaWell.left(opened, on, up));
    const walls = [1, 2, 4, 9, 14].map(high => ArenaWell.left(opened, on, high, { at: opened.row + 3 }));
    return [...floors, ...walls].reduce((n, left) => n * (1 - left), 1);
  }
}

describe('whoever plays', () => {
  const at: Point = [30, 28], corners: Point[] = [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  test('is seen whole under any number of floors, and some squares about them, from near and far and at any corner', () => {
    for (const many of [1, 2, 3, 4]) {
      for (const scale of [34, 67, 113]) {
        for (const corner of corners) {
          const lens = Under.lens(at, scale, corner), opened = Under.opened(at, many, lens);
          // Their feet, their head, and about them.
          for (const [a, b] of [[0, 0], [0, -1.8], [2.5, 0], [-2.5, 0], [0, -3], [0, 2]] as const) {
            expect(Under.shows([at[0] + a, at[1] + b], many, lens, opened)).toBeGreaterThan(0.99);
          }
        }
      }
    }
  });
  test('is seen by one round opening through all of it, further the higher that is, and with no wall gone beyond it', () => {
    const lens = Under.lens(at, 67, [0, 0]), opened = Under.opened(at, 4, lens), [x, y] = opened.at;
    const ends = [4, 8, 12, 16].map(up =>
      Array.from({ length: 900 }, (_, far) => far).find(far => ArenaWell.left(opened, [x + far, y], up) === 1)!);
    expect(ends).toEqual([...ends].sort((a, b) => a - b));
    for (const turn of [0, 1, 2, 3, 4, 5]) {
      const way: Point = [x + Math.cos(turn) * ends[0]! * 0.9, y + Math.sin(turn) * ends[0]! * 0.9];
      expect(ArenaWell.left(opened, way, 4)).toBeCloseTo(ArenaWell.left(opened, [x + ends[0]! * 0.9, y], 4), 6);
    }
    // What is behind them hides nothing of them, and the foot of what is before them stays.
    expect(ArenaWell.left(opened, [x, y], 4, { at: opened.row - 2 })).toBe(1);
    expect(ArenaWell.left(opened, [x, y], 0, { at: opened.row + 2 })).toBe(1);
  });
  test('opens nothing where there is nothing over them', () => {
    const open: Point = [30, 50], lens = Under.lens(open, 67, [0, 0]);
    expect(Under.opened(open, 0, lens).open).toBe(0);
    expect(Under.opened(at, 0, Under.lens(at, 67, [0, 0])).open).toBe(1);
  });
  // Nothing flashes (test/small/no-flash): in and out from under it ten times in two seconds, it is open throughout.
  test('has it open by even steps, and not by turns, as they go in and out from under', () => {
    const well = new ArenaWell(), out: Point = [30, 50];
    const at60 = (from: Point): number => Under.opened(from, 0, Under.lens(from, 67, [0, 0]), well).open;
    at60(out);
    const opens = Array.from({ length: 30 }, () => at60(at));
    expect([opens[0]! < 0.1, opens.at(-1)]).toEqual([true, 1]);
    expect(Array.from({ length: 150 }, (_, i) => at60(i % 12 < 6 ? at : out))).toEqual(Array<number>(150).fill(1));
    const shuts = Array.from({ length: 120 }, () => at60(out));
    expect(shuts.at(-1)).toBe(0);
    for (const [i, n] of shuts.slice(1).entries()) { expect(Math.abs(n - shuts[i]!)).toBeLessThan(0.03); }
  });
  test('is found by the eye that draws: what covers them is asked along the line to it', () => {
    const scale = 67, lens = Under.lens(at, scale, [1, 1]), on = lens.view(at), looks = { lens, size: Under.size };
    // A floor of four squares, put just where it is drawn over them at twelve squares up, and one a little aside of it.
    const [x, y] = ArenaEye.storey(lens, Under.size, 12).square(on);
    const floor = (dx: number): { floors: { arena: Arena; up: number }[]; masses: [] } => ({ masses: [], floors: [{
      up: 12, arena: { pointed: [{ what: 'room', outline: [[x + dx - 2, y - 2], [x + dx + 2, y - 2], [x + dx + 2, y + 2],
        [x + dx - 2, y + 2]] }] } as unknown as Arena }] });
    expect([0, 4].map(dx => ArenaWell.covers(on, { at, up: 0 }, floor(dx), looks))).toEqual([true, false]);
  });
});
