import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanBuilt, PlanKnown, PlanRelief, PlanWalls, type FloorPlan, type Picture } from '../src/index';
import { BathHouse } from './use-book';

// Two rooms, one over the other, and a way from the second to a third.
class Two {
  static readonly unit = 8;
  static readonly plan = FloorPlanner.plan({ seed: 'two', made: 'built', age: 0, wet: 0, leaving: [],
    places: [{ id: 'hall', at: [0, 0], use: 'supper' }, { id: 'cell', at: [0, 1] }, { id: 'far', at: [1, 1], shape: 'square' }],
    ways: [{ id: 'w', a: 'hall', b: 'cell', kind: 'door' }, { id: 'v', a: 'cell', b: 'far', kind: 'passage' }] }, BathHouse.book);
  // Red, green, blue and how solid, at a point of the plan.
  static at({ rgba, wide, box }: Picture, x: number, y: number): number[] {
    const [i, j] = [Math.floor((x - box[0]) * this.unit), Math.floor((y - box[1]) * this.unit)];
    return [...rgba.subarray((j * wide + i) * 4, (j * wide + i) * 4 + 4)];
  }
  static light(picture: Picture, { rooms, width }: FloorPlan, id: string): number {
    const { squares } = rooms.find(r => r.id === id)!;
    return squares.reduce((sum, s) => sum + this.at(picture, s % width + 0.5, Math.floor(s / width) + 0.5)[0]!, 0)
      / squares.length;
  }
}
describe('a floor painted', () => {
  const { plan, unit } = Two, relief = new PlanRelief(plan, unit), picture = relief.picture('cell'), dark = relief.picture();
  it('is all of it on the picture, and nothing far from it is', () => {
    expect(PlanBuilt.wrong(plan, BathHouse.book)).toEqual([]);
    expect([picture.wide, picture.tall]).toEqual([picture.box[2] * unit, picture.box[3] * unit]);
    const bare = plan.floor.flatMap((lying, s) => lying && Two.at(picture, s % plan.width + 0.5,
      Math.floor(s / plan.width) + 0.5)[3] !== 255 ? [s] : []);
    expect(bare).toEqual([]);
    expect(Two.at(picture, picture.box[0] + 0.1, picture.box[1] + 0.1)[3]).toBe(0);
  });
  it('shows the room the company is in by its lantern, and no other by it', () => {
    expect(Two.light(picture, plan, 'cell')).toBeGreaterThan(Two.light(dark, plan, 'cell') * 1.25);
    expect(Two.light(picture, plan, 'hall')).toBeLessThan(Two.light(dark, plan, 'hall') * 1.05);
  });
  it('has the wall behind a room standing and the one before it cut low', () => {
    const [x, y, w, h] = plan.rooms.find(r => r.id === 'far')!.at, open = PlanWalls.of(plan);
    // A column of it where no way goes through either wall.
    const column = Array.from({ length: w }, (_, i) => x + i + 0.5)
      .find(c => ![y - 2.5, y - 1.5, y - 0.5, y + h + 0.5].some(row => PlanWalls.open(open, c, row)))!;
    expect(Two.at(picture, column, y - 0.9)[3]).toBe(255);
    // Its top is not over the last of the floor, and past the foot it stands on there is nothing.
    expect(Two.at(picture, column, y + h - 0.05)[3]).toBe(255);
    expect(Two.at(picture, column, y + h + 2.6)[3]).toBeLessThan(255);
  });
  it('is the same picture whenever it is made', () => {
    expect(new PlanRelief(plan, unit).picture('cell').rgba).toEqual(picture.rgba);
  });
  it('goes off into the dark where a way goes on to what is not known', () => {
    const known = PlanKnown.of(plan, { rooms: new Set(['hall', 'cell']), ways: new Set(['w', 'v']), leaving: new Set() });
    const shown = new PlanRelief(known, unit).picture('cell'), way = known.ways.find(v => v.open !== undefined)!;
    const { squares, open } = way, on = [[1, 0], [0, 1], [-1, 0], [0, -1]][open!]!;
    const solid = [squares[0]!, squares.at(-1)!].map((s, i) => Two.at(shown, s % known.width + 0.5 + on[0]! * 0.45 * i,
      Math.floor(s / known.width) + 0.5 + on[1]! * 0.45 * i)[3]!);
    expect(solid[0]).toBe(255);
    expect(solid[1]).toBeLessThan(120);
  });
});
