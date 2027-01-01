import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { ArenaMarks } from '../../web/arenas/arena-marks';

// One canvas is looked at through one lens and then another, as a run begins on the hall's (OR-14349).
describe('the marks over a floor', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle'), page = globalThis as Record<string, unknown>;
  const [document] = [page.document];
  beforeAll(() => {
    page.getComputedStyle = () => ({ getPropertyValue: () => '#fff' });
    page.document = { documentElement: {} };
  });
  afterAll(() => {
    if (had) { Object.defineProperty(globalThis, 'getComputedStyle', had); } else { delete page.getComputedStyle; }
    if (document === undefined) { delete page.document; } else { page.document = document; }
  });
  test('are put where the lens that is looked through now has them', () => {
    const went: Point[] = [];
    const lens = (off: number): ConstructorParameters<typeof ArenaMarks>[1] =>
      ({ scale: 10, view: ([x, y]) => [x * 10 + off, y * 10] });
    const on = { beginPath: () => undefined, closePath: () => undefined, lineTo: () => undefined,
      moveTo: (x: number, y: number) => { went.push([x, y]); } } as unknown as CanvasRenderingContext2D;
    const marks = new ArenaMarks(on, lens(0));
    marks.path({ outline: [[1, 1], [2, 1], [2, 2]] }, 1);
    marks.sees(lens(500));
    marks.path({ outline: [[1, 1], [2, 1], [2, 2]] }, 1);
    expect(went).toEqual([[10, 10], [510, 10]]);
  });
});
