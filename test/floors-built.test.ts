import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanBuilt, PlanWalls } from 'kyr-cartographer';
import { Floors } from '../packages/kyr-cartographer/test/floors';

// Two hundred floors made by chance, each harder than anybody would write, looked at as places somebody built: one wall
// about each, with no rock in the mouth of a way or a stair and no step where two shapes meet; nothing standing in a
// wall, in a doorway or in another thing; no two doors touching; and each thing where it would be of use.
describe('two hundred floors as they are built', () => {
  const plans = Array.from({ length: 200 }, (_, n) => FloorPlanner.plan(Floors.asked(n)));
  it('have one wall, whole mouths, doors apart, and their furniture on the floor', () => {
    expect(plans.flatMap((p, n) => PlanBuilt.wrong(p).map(w => `${n}: ${w}`))).toEqual([]);
  });
  // A corridor hard against a room it does not go to, or against another corridor, looks a mistake: it is had only
  // where a way cut later has nowhere else to go.
  it('have few corridors along the wall of a room they do not go to', () => {
    const [hard, all] = [plans.reduce((n, p) => n + PlanWalls.hugged(p).length, 0),
      plans.reduce((n, p) => n + p.ways.reduce((m, w) => m + w.squares.length, 0), 0)];
    expect(hard / all).toBeLessThan(0.016);
  });
});
