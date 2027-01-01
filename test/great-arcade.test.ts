import { describe, expect, it } from 'bun:test';
import { LooseThings, Overhead, PlanStops, Reach, type Point } from 'kyr-cartographer';
import { ArenaBook } from '../scripts/arenas/arena-book';

// The one way out of the hall (DR-702, OR-14201), and the arches over it: nothing of them is painted but the arches
// themselves, small.
describe('the long arcade', () => {
  const { plan, comes } = ArenaBook.all.laid('hall-of-the-tree', 'one'), [ox, oy] = plan.from;
  // A place on the road, so far from the wall of the hall.
  const road = (down: number, aside = 0): Point => [ox + 148 + aside, oy + 97 + down];
  const over = Overhead.of(plan).filter(o => o.piece);
  const rows = [1.4, 51.6].flatMap(y => [0, 1, 2, 3, 4, 5].map(i => y + i * 5.2));
  const within = (line: readonly Point[], [x, y]: Point): boolean => line.reduce((on, [ax, ay], i) => {
    const [bx, by] = line.at(i - 1)!;
    return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !on : on;
  }, false);
  it('is walked from the throne to the gate, by one and by a body of two, with no page between', () => {
    const grid = PlanStops.of(LooseThings.apart(plan).floor);
    for (const across of [1, 2]) {
      const reach = new Reach(grid, across), far = reach.from([ox + 148, oy + 9]);
      for (const down of [0, 10, 39.5, 70, 90]) { expect(far[reach.point(road(down))]).toBeGreaterThan(0); }
    }
    expect(comes?.map(c => c.wakes)).toEqual(['cleric']);
  });
  it('has a walk over its gate from tower to tower, with a wall about it that stops a step and lets a bolt over', () => {
    const { plan: over, spawns } = ArenaBook.all.laid('over-the-gate', 'one'), grid = PlanStops.of(over), { fine } = grid;
    const at = ([x, y]: Point): number => Math.floor(y * fine) * grid.wide + Math.floor(x * fine);
    const [west, east] = spawns.map(s => s.at) as [Point, Point], reach = new Reach(grid, 1);
    expect(reach.from(west)[reach.point(east)]).toBeGreaterThan(0);
    // The low wall on either side of the walk's middle; and it lies over the road that is gone along under it.
    for (const down of [84, 89]) { expect([grid.step[at(road(down))], grid.bolt[at(road(down))]]).toEqual([1, 0]); }
    expect([over, plan].map(p => PlanStops.of(p).step[at(road(86.5))])).toEqual([0, 0]);
  });
  it('has five arches and more on either side of its forecourt, and a pier of each stops a step and a bolt', () => {
    const grid = PlanStops.of(plan), { fine, wide } = grid;
    const at = (grid_: Uint8Array, [x, y]: Point): number => grid_[Math.floor(y * fine) * wide + Math.floor(x * fine)]!;
    const across = plan.shapes!.spans!.filter(({ from, to }) => from[1] === to[1]);
    expect(across.length).toBeGreaterThanOrEqual(12);
    for (const down of rows) {
      for (const pier of [road(down, -7), road(down, 7)]) {
        expect([at(grid.step, pier), at(grid.bolt, pier)]).not.toContain(0);
      }
      expect(at(grid.bolt, road(down))).toBe(0);
    }
  });
  it('lets go the one arch that hides whoever walks there, and never two of those across the road', () => {
    const hidden = Array.from({ length: 300 }, (_, i) =>
      over.filter(o => within(o.beneath, road(i * 0.3))).length);
    expect(hidden.reduce((a, b) => Math.max(a, b), 0)).toBe(1);
    // Most of the way there is clear sky over whoever goes down the middle of it.
    expect(hidden.filter(n => n === 0).length).toBeGreaterThan(hidden.length * 0.45);
  });
  it('has each arch a picture of its own, clear about its edge at every size', () => {
    expect(new Set(over.map(o => o.of)).size).toBe(over.length);
    const one = over.find(o => o.of.startsWith('arch@') && o.piece![2] > 14)!;
    for (const unit of [12, 24]) {
      const { wide, tall, rgba } = Overhead.piece(plan, one.of, unit);
      let edge = 0, seen = 0;
      for (let s = 0; s < wide * tall; s++) {
        const [x, y] = [s % wide, Math.floor(s / wide)], clear = !rgba[s * 4 + 3];
        if (!clear) { seen++; if (x < 2 || y < 2 || x >= wide - 2 || y >= tall - 2) { edge++; } }
      }
      expect([unit, edge, seen > wide * tall * 0.1]).toEqual([unit, 0, true]);
    }
  });
  it('has something of its own under each arch of a side, unlike that under the next', () => {
    const bays = rows.filter((_, i) => i % 6).map(down => down - 2.6);
    for (const side of [-1, 1]) {
      const kinds = bays.map(down => {
        const [x, y] = road(down, side * 9.2);
        return plan.fixtures.filter(({ at: [l, t, w, h] }) =>
          Math.abs(l + w / 2 - x) < 0.8 && Math.abs(t + h / 2 - y) < 0.8).map(f => f.kind).join();
      });
      expect(kinds.every((kind, i) => kind !== '' && kind !== kinds[i + 1])).toBe(true);
    }
  });
});
