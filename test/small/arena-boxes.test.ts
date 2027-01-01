import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Point, StructureMass } from 'kyr-cartographer';
import type { Frame, Storey } from '../../web/arenas/arena-painter';
import { ArenaPlainStoreys } from '../../web/arenas/arena-plain-storeys';
import { type On, PlainEye } from '../../web/arenas/plain-eye';
import { Both } from '../support/arena-both';

// Plain boxes at known places over three floors, looked at as a ward is. What is met first on the line from the eye is
// to be what is drawn last there (OR-14331).
class Boxes {
  static readonly floors = [0, 4, 8] as const;
  private static readonly tall = [[0, 4], [0, 8], [0, 11], [4, 8], [4, 11], [8, 11], [0, 2], [4, 5]] as const;
  // In rows, each set aside of the one before it, so that what is high leans over what is behind it.
  static readonly all: readonly StructureMass[] = Array.from({ length: 24 }, (_, i) => {
    const [from, to] = this.tall[i * 5 % 8]!, row = Math.floor(i / 6);
    const [x, y] = [3 + i % 6 * 5 + row % 2 * 2, 3 + row * 5];
    return { id: `box ${i}`, from, to, roof: 'flat', stuff: 'stone',
      outline: [[x, y], [x + 3, y], [x + 3, y + 3], [x, y + 3]] };
  });
  static readonly canvas = [1400, 1000] as const;
  static readonly view = { x: 120, y: 190, scale: 34, wide: 1400, tall: 1000 };
  static readonly focal = 3300;
  static eye(up: number): PlainEye { return new PlainEye(this.view, this.focal, up); }
  // The square that is seen at a place on the canvas, at some height.
  static square([x, y]: On, high: number, up: number): Point {
    const eye = this.eye(up), o = eye.put([0, 0, high]), a = eye.put([1, 1, high]);
    return [(x - o[0]) / (a[0] - o[0]), (y - o[1]) / (a[1] - o[1])];
  }
  // Which box the line from the eye comes to first, going down it.
  static first(at: On, up: number): string | undefined {
    for (let high = 11; high >= 0; high -= 0.1) {
      const [x, y] = this.square(at, high, up);
      const met = this.all.find(({ from, to, outline: [[l, t] = [0, 0], , [r, b] = [0, 0]] }) =>
        high >= from && high <= to && x >= l && x <= r && y >= t && y <= b);
      if (met) { return met.id; }
    }
    return undefined;
  }
}

describe('boxes on three floors', () => {
  const was = globalThis.document;
  beforeAll(() => { Object.assign(globalThis, { document: { createElement: () => ({}) } }); });
  afterAll(() => { Object.assign(globalThis, { document: was }); });
  // All the shapes that are filled, in turn, each by its corners.
  const filled = (masses: readonly StructureMass[], up: number): On[][] => {
    const out: On[][] = [];
    let line: On[] = [];
    const on = Both.any({ beginPath: () => { line = []; }, moveTo: (...p: On) => { line.push(p); },
      lineTo: (...p: On) => { line.push(p); }, fill: () => { out.push(line); } });
    const all = Boxes.floors.map((high, floor) => ({ arena: `${floor}`, floor, up: high }));
    const storeyed = { up, all, masses };
    const storey = (at: number): Storey => ({ arena: {}, at, up: Boxes.floors[at], view: Boxes.view, tiles: [],
      solid: [], stone: [], carried: 99 }) as unknown as Storey;
    const frame = { arena: { storeyed }, canvas: Boxes.canvas, storeys: { under: [storey(0)], own: storey(1),
      over: [storey(2)], view: Boxes.view, up, focal: Boxes.focal, well: { at: [0, 0], wide: 60, open: 0,
      row: 0, up } } };
    const by = new ArenaPlainStoreys(on);
    for (const part of ['under', 'own', 'over'] as const) { by[part](frame as unknown as Frame); }
    return out;
  };
  const inside = ([x, y]: On, line: readonly On[]): boolean => line.reduce((odd, [a, b], i) => {
    const [c, d] = line.at(i - 1)!;
    return b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a ? !odd : odd;
  }, false);
  test.each([0, 4, 8])('hide one another on a plain canvas as they stand, from %i squares up', up => {
    const whose = new Map(Boxes.all.flatMap(m => filled([m], up).map(line => [line.join(' '), m.id] as const)));
    const drawn = filled(Boxes.all, up).map(line => ({ line, id: whose.get(line.join(' ')) })).reverse();
    const wrong: string[] = [];
    let asked = 0;
    for (let x = 20; x < 1400; x += 31) {
      for (let y = 20; y < 1000; y += 31) {
        // Not near an edge: a box has a low wall about its top, and a ledge.
        const near = [[0, 0], [-30, 0], [30, 0], [0, -30], [0, 30]].map(([a, b]) => Boxes.first([x + a!, y + b!], up));
        if (!near[0] || near.some(id => id !== near[0])) { continue; }
        asked++;
        const top = drawn.find(({ line }) => inside([x, y], line))?.id;
        if (top !== near[0]) { wrong.push(`${x},${y}: ${top} over ${near[0]}`); }
      }
    }
    expect([asked > 100, wrong]).toEqual([true, []]);
  });
  // The card tells what is nearer by the row it is in (wardCorners).
  test('are told apart by their rows: what is higher on a line from the eye is in a nearer one', () => {
    for (const at of [[0, 0], [1400, 0], [700, 500], [0, 1000], [1400, 1000]] as const) {
      const rows = [0, 2, 4, 8, 11].map(high => Boxes.square(at, high, 4)[1]);
      expect(rows).toEqual([...rows].sort((a, b) => a - b));
    }
  });
});
