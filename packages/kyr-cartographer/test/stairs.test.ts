import { describe, expect, test } from 'bun:test';
import { Brush } from '../src/relief/brush';
import { StairCut } from '../src/relief/stair-cut';
import { StairUp } from '../src/relief/stair-up';
import { StairShape } from '../src/index';
import type { Box, Side } from '../src/index';

const floor = [150, 144, 134] as const, unit = 24;
class Looked {
  static brush(): Brush { return new Brush(8 * unit, 8 * unit, { unit, left: 0, top: 0 }); }
  // What of a colour there is in a part of it, each point by itself.
  static mean({ paint, wide }: Brush, [x, y, w, h]: Box, of = 0): number {
    let sum = 0, many = 0;
    for (let j = Math.round(y * unit); j < (y + h) * unit; j++) {
      for (let i = Math.round(x * unit); i < (x + w) * unit; i++) { sum += paint[(j * wide + i) * 4 + of]!; many++; }
    }
    return sum / many;
  }
  static on([x, y]: readonly number[], way: readonly number[], far: number): [number, number] {
    return [x! + way[0]! * far, y! + way[1]! * far];
  }
}

describe('a stair is a body', () => {
  test('whoever goes on it is so far under the floor or over it as the step that they stand on', () => {
    for (const side of [0, 1, 2, 3] as const) {
      const at: Box = side % 2 ? [2, 2, 2, 5] : [2, 2, 5, 2], down = new StairShape(at, side, 'down');
      const middle: [number, number] = side % 2 ? [3, 4.5] : [4.5, 3], way = [[1, 0], [0, 1], [-1, 0], [0, -1]][side]!;
      const highs = [-2.6, -2.4, -1, 0, 1, 2.4, 2.6].map(far => down.height(Looked.on(middle, way, far)));
      expect(highs[0]).toBe(0);
      expect(highs[6]).toBe(0);
      expect(highs.slice(0, 6)).toEqual(highs.slice(0, 6).sort((a, b) => b - a));
      expect(highs[5]).toBeCloseTo(-down.rise, 1);
      expect(new StairShape(at, side, 'up').height(Looked.on(middle, way, 1))).toBeGreaterThan(0.5);
    }
  });

  test('one that goes down darkens as it goes, and is warm at its foot where something burns there', () => {
    for (const side of [0, 1, 2, 3] as const satisfies readonly Side[]) {
      const at: Box = side % 2 ? [3, 1.5, 2, 5] : [1.5, 3, 5, 2], shape = new StairShape(at, side, 'down');
      const ends: [Box, Box] = [side % 2 ? [3.4, 1.6, 1.2, 1] : [1.6, 3.4, 1, 1.2],
        side % 2 ? [3.4, 5.4, 1.2, 1] : [5.4, 3.4, 1, 1.2]];
      const [head, foot] = side < 2 ? ends : [ends[1], ends[0]], [dark, lit] = [Looked.brush(), Looked.brush()];
      new StairCut(dark, shape, { floor }).paint();
      new StairCut(lit, shape, { floor, lit: true }).paint();
      expect(Looked.mean(dark, foot)).toBeLessThan(Looked.mean(dark, head) * 0.6);
      // Of one that comes toward the eye or goes straight from it the foot is mostly hidden, and only its glow is seen.
      expect(Looked.mean(lit, foot) / Looked.mean(lit, foot, 2)).toBeGreaterThan(side % 2 ? 1.15 : 1.6);
      expect(Looked.mean(lit, head) / Looked.mean(lit, head, 2)).toBeLessThan(1.3);
    }
  });

  test('of one that goes down the far wall is seen, and the steps go in under the near edge', () => {
    const on = Looked.brush();
    new StairCut(on, new StairShape([1.5, 3, 5, 2], 0, 'down'), { floor }).paint();
    // Near its foot the strip under the further edge is the top of a wall, which has the light, and by the nearer edge
    // a step is seen that lies deep; at its head both are one step.
    const [far, near, head, by] = [[5.6, 3.1], [5.6, 4.7], [1.6, 3.4], [1.6, 4.7]]
      .map(([x, y]) => Looked.mean(on, [x!, y!, 0.4, 0.1])) as [number, number, number, number];
    expect(far).toBeGreaterThan(near * 1.4);
    expect(head / by).toBeLessThan(1.3);
  });

  test('one that goes up stands on the floor, and casts a shadow as high as it is', () => {
    const on = Looked.brush(), shape = new StairShape([1.5, 4, 5, 2], 0, 'up');
    new StairUp(on, Looked.brush(), shape, floor).paint();
    expect([...on.high].some(h => h / unit > shape.rise)).toBe(true);
    // Its faces are seen over the floor behind it, as far up the page as it is high.
    const top = [...on.surfaces!.values()].flatMap(r => r.filter((_, i) => i % 6 === 1))
      .reduce((least, y) => Math.min(least, y), Infinity);
    expect(top / unit).toBeLessThan(4 - shape.rise);
  });
});
