import { describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaBirds, type Comes } from '../web/arenas/arena-birds';
import { ArenaDraws } from '../web/arenas/arena-draws';
import { ArenaGround } from '../web/arenas/arena-ground';
import { ArenaWalk } from '../web/arenas/arena-walk';

// The doves asleep on the star of the king's forecourt (DR-689), on an open floor, and with nothing drawn.
describe('the birds of an arena', () => {
  const roosts = [{ at: [30, 30], reach: 5, many: 9 }, { at: [14, 48], reach: 2.2, many: 0 },
    { at: [46, 12], reach: 2.2, many: 0 }] as const;
  const ground = new ArenaGround({ wide: 60, tall: 60, fine: 4, step: [60 * 60 * 16] });
  const birds = () => new ArenaBirds(roosts, ground, new ArenaDraws('birds'));
  const nobody: Comes = { at: [1, 1], pace: 0, strikes: false };
  // By a line from one place to another, so much of a square to a tick.
  const goes = (b: ArenaBirds, [x, y]: Point, [dx, dy]: Point, pace: number): number[] => {
    const up = new Set<number>();
    for (let i = 0; i < 80 / pace; i++) {
      b.on({ at: [x + dx * i * pace * 0.225, y + dy * i * pace * 0.225], pace, strikes: false });
      for (const o of b.all) { if (o.doing === 'flies') { up.add(o.id); } }
    }
    return [...up];
  };
  const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  test('sleep apart, and ask for nothing until somebody comes', () => {
    const b = birds();
    for (let i = 0; i < 100; i++) { b.on(nobody); }
    expect([b.astir, b.all.length]).toEqual([false, 9]);
    for (const o of b.all) { expect(b.all.filter(p => p !== o && far(p.at, o.at) < 0.6)).toEqual([]); }
  });
  test('only shift for one who walks through them, and go up before one who runs, or strikes', () => {
    const walked = birds(), were = walked.all.map(o => o.at);
    expect(goes(walked, [30, 20], [0, 1], 0.34)).toEqual([]);
    expect(walked.all.some((o, i) => far(o.at, were[i]!) > 0.5)).toBe(true);
    expect(goes(birds(), [30, 20], [0, 1], 1)).toHaveLength(9);
    const struck = birds();
    struck.on({ at: [30, 30], pace: 0, strikes: true });
    for (let i = 0; i < 40; i++) { struck.on(nobody); }
    expect(struck.all.filter(o => o.doing !== 'flies')).toEqual([]);
  });
  test('go over the arches, are some twenty seconds in the air, and sleep again together at another place', () => {
    const b = birds();
    goes(b, [30, 20], [0, 1], 1);
    let [high, ticks] = [0, 0];
    for (; b.all.some(o => o.doing === 'flies') && ticks < 3000; ticks++) {
      b.on(nobody);
      high = Math.max(high, ...b.all.map(o => o.up));
    }
    expect(high).toBeGreaterThan(8);
    expect([ticks > 450, ticks < 1100]).toEqual([true, true]);
    const [roost] = b.all.map(o => o.roost);
    expect([roost !== 0, b.all.every(o => o.roost === roost && o.up === 0)]).toEqual([true, true]);
    expect(b.all.every(o => far(o.at, roosts[roost!]!.at) < 3.5)).toBe(true);
    for (let i = 0; i < 300; i++) { b.on(nobody); }
    expect(b.astir).toBe(false);
  });
  test('are walked by slowly where a way is asked for at less than the whole of a pace', () => {
    const walk = new ArenaWalk(ground, [10, 10]);
    walk.head([0.34, 0]);
    for (let i = 0; i < 10; i++) { walk.tick(); }
    expect(walk.pace).toBeCloseTo(0.34, 2);
  });
  test('have places on the hall’s ground where a bird can stand', () => {
    const { roosts: laid = [] } = ArenaBook.all.laid('hall-of-the-tree', 'one');
    expect(laid.map(r => r.many)).toEqual([9, 0, 0, 0, 0]);
  });
});
