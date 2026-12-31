import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanKnown, PlanWalked, type FloorPlan } from 'kyr-cartographer';
import { Floors } from '../packages/kyr-cartographer/test/floors';
import { RoomUses } from '../src/topology/room-uses';

// The same two hundred floors as floors-built's, walked point by point as they are painted (DR-668): nothing is asked
// of the squares they were laid by, only of what is open in the picture.
describe('two hundred floors as they are walked', () => {
  const plans = Array.from({ length: 200 }, (_, n) => FloorPlanner.plan(Floors.asked(n, RoomUses.book), RoomUses.book));
  const wrong = (plan: FloorPlan, n: number): string[] => PlanWalked.wrong(plan).map(w => `${n}: ${w}`);
  it('go from room to room by their ways, and by nothing else', () => {
    expect(plans.flatMap(wrong)).toEqual([]);
  }, 30_000);
  it('and so does as much of them as is known', () => {
    expect(plans.slice(0, 40).map((p, n) => PlanKnown.of(p, { leaving: new Set(['up']),
      rooms: new Set(p.rooms.filter((_, i) => (i + n) % 3).map(r => r.id)),
      ways: new Set(p.ways.filter((_, i) => (i + n) % 5).map(w => w.id)) })).flatMap(wrong)).toEqual([]);
  });
});
