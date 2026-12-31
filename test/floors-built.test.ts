import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanBuilt, PlanRelief, PlanWalls } from 'kyr-cartographer';
import { Floors } from '../packages/kyr-cartographer/test/floors';
import { RoomUses } from '../src/topology/room-uses';

// Two hundred floors made by chance, each harder than anybody would write, looked at as places somebody built: one wall
// about each, with no rock in the mouth of a way or a stair and no step where two shapes meet; nothing standing in a
// wall, in a doorway or in another thing; no two doors touching; and each thing where it would be of use.
describe('two hundred floors as they are built', () => {
  const plans = Array.from({ length: 200 }, (_, n) => FloorPlanner.plan(Floors.asked(n, RoomUses.book), RoomUses.book));
  it('have one wall, whole mouths, doors apart, and their furniture on the floor', () => {
    expect(plans.flatMap((p, n) => PlanBuilt.wrong(p, RoomUses.book).map(w => `${n}: ${w}`))).toEqual([]);
  });
  // A corridor hard against a room it does not go to, or against another corridor, looks a mistake: it is had only
  // where a way cut later has nowhere else to go.
  it('have few corridors along the wall of a room they do not go to', () => {
    const [hard, all] = [plans.reduce((n, p) => n + PlanWalls.hugged(p).length, 0),
      plans.reduce((n, p) => n + p.ways.reduce((m, w) => m + w.squares.length, 0), 0)];
    expect(hard / all).toBeLessThan(0.016);
  });
  // Painted from without (OR-13977): a face there is a hair less solid than all else, 254 of 255. Ten of them.
  it('have a face under whatever is outermost, in every column, and none over a floor', () => {
    const unit = 8, wrong: string[] = [];
    let columns = 0;
    for (const [n, plan] of plans.slice(0, 10).entries()) {
      const relief = new PlanRelief(plan, unit), { sheet: { open }, walls: { high } } = relief;
      const { rgba, wide, tall } = relief.picture(), rows = Array.from({ length: tall }, (_, y) => y);
      for (let x = unit * 3; x < wide - unit * 3; x += unit / 2) {
        const floor = new Set(rows.filter(y => open.at[y * wide + x]! > 0.5));
        const faced = new Set(rows.filter(y => rgba[(y * wide + x) * 4 + 3] === 254));
        if (!floor.size) { continue; }
        const last = rows.findLast(y => floor.has(y) || high[y * wide + x])!;
        if (!faced.has(last + 1) || !faced.has(last + unit)) { wrong.push(`${n}: nothing under ${x}`); }
        // Where there is floor for two squares below as well, no nearer wall stands up over it.
        for (const y of floor) {
          if (faced.has(y) && floor.has(y + unit) && floor.has(y + 2 * unit)) { wrong.push(`${n}: over ${x} ${y}`); }
        }
        columns++;
      }
    }
    expect(wrong).toEqual([]);
    expect(columns).toBeGreaterThan(500);
  });
});
