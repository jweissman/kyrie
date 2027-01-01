import { describe, expect, it } from 'bun:test';
import { PlanStops, Reach, type FloorPlan } from 'kyr-cartographer';
import { UnderTheHall } from '../src/topology/arenas/under-the-hall';

// What stands in a room shuts none of its doors (OR-14130).
describe('a furnished floor', () => {
  // The rooms nobody can come to who goes about on it, a square across.
  const lost = (plan: FloorPlan, start: readonly [number, number]): string[] => {
    const reach = new Reach(PlanStops.of(plan), 1), far = reach.from(start);
    return plan.rooms.filter(room => !room.squares.some(s =>
      far[reach.point([s % plan.width + 0.5, Math.floor(s / plan.width) + 0.5])]! >= 0)).map(room => room.id);
  };
  // In each of these an altar, a throne or a fire once stood across the way to a door.
  const floors = [['one', 10], ['two', 6], ['three', 7], ['three', 9], ['three', 10], ['five', 6], ['six', 2]] as const;
  for (const [key, deep] of floors) {
    it(`lets every room be come to, under the hall: ${key}, ${deep} down`, () => {
      const { plan, start } = UnderTheHall.laid(key, deep);
      expect(lost(plan, start)).toEqual([]);
      expect(plan.fixtures.some(f => ['altar', 'throne', 'fire'].includes(f.kind))).toBe(true);
    });
  }
});
