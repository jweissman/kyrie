import { describe, expect, it } from 'bun:test';
import { Brush } from '../src/relief/brush';
import type { Point } from '../src/plan-types';

// A line painted half clear on nothing, and how much of each point it covers.
class Band {
  static readonly unit = 24;
  static of(line: readonly Point[], wide: number): Brush {
    const on = new Brush(12 * this.unit, 12 * this.unit, { unit: this.unit, left: 0, top: 0 });
    on.band(line, wide, { colour: [200, 180, 160], dark: 0.6 });
    return on;
  }
  static at(on: Brush, [x, y]: Point): number {
    return on.paint[(Math.floor(y * this.unit) * on.wide + Math.floor(x * this.unit)) * 4 + 3]!;
  }
  static round(far: number, n: number): Point[] {
    return Array.from({ length: n }, (_, i): Point => this.on(far, i / n));
  }
  static on(far: number, turn: number): Point {
    return [6 + far * Math.cos(turn * 2 * Math.PI), 6 + far * Math.sin(turn * 2 * Math.PI)];
  }
}
describe('a band painted half clear', () => {
  it('is one ring and no string of strips: as thick at its joints as between them, on both its edges', () => {
    const ring = Band.round(4, 16), on = Band.of([...ring, ring[0]!], 1);
    for (const far of [3.6, 4, 4.3]) {
      const seen = Array.from({ length: 360 }, (_, i) => Band.at(on, Band.on(far, i / 360)));
      expect(Math.max(...seen)).toBeCloseTo(0.6, 5);
      expect(Math.min(...seen)).toBeCloseTo(0.6, 5);
    }
    expect(Band.at(on, [6, 6])).toBe(0);
  });
  it('fills the corners of a box, and stops where an open line does', () => {
    const box = Band.of([[2, 2], [10, 2], [10, 10], [2, 10], [2, 2]], 1);
    for (const corner of [[1.6, 1.6], [10.4, 1.6], [10.4, 10.4], [1.6, 10.4], [2.4, 2.4]] as const) {
      expect(Band.at(box, corner)).toBeCloseTo(0.6, 5);
    }
    const open = Band.of([[2, 6], [8, 6]], 1);
    expect([[1.8, 6], [5, 6], [8.2, 6]].map(at => Band.at(open, at as Point) > 0)).toEqual([false, true, false]);
  });
});
