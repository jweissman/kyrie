import { describe, expect, test } from 'bun:test';
import type { Rect } from '../../src/topology/city/squares';
import { WendingCross } from '../../src/topology/village/wending-cross';
import { WendingPlan, type House } from '../../src/topology/village/wending-plan';

// The mill's stair once went up across its door (the owner, 1 January 2027): whoever goes in at a door has as much clear
// floor as it is wide, for two squares before them on either side of it, with no stair, wall or thing on that.
describe('the doors of Wending Cross', () => {
  const houses = Object.entries<House>(WendingPlan.houses);
  const stairs = [...houses.flatMap(([, { stair }]) => stair ? [stair.at] : []), ...WendingPlan.climbs.map(c => c.at)];
  const clear = (x: number, y: number): boolean => WendingCross.ground(x, y)
    && !stairs.some((at: Rect) => WendingPlan.in(at, x, y));
  const before = ([x, y, w, h]: Rect): [number, number][] => Array.from({ length: 5 * Math.max(w, h) }, (_, i) => {
    const off = Math.floor(i / Math.max(w, h)) - 1.5, along = i % Math.max(w, h) + 0.5;
    return h > w ? [x + off, y + along] : [x + along, y + off];
  });
  test.each(houses.flatMap(([id, { doors = [] }]) => doors.map(door => [id, door] as const)))(
    'of the %s, at %p, are clear within and without', (_, door) => {
      expect(before(door).filter(([x, y]) => !clear(x, y))).toEqual([]);
    });
});
