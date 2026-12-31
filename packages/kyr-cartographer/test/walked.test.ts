import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanKnown, PlanWalked, StructureWalked, type Point, type WalkedStructure } from '../src/index';
import { Floors } from './floors';
import { BathHouse } from './use-book';

// A court with a shrine in the middle of it, a hall beside it and a cellar under the hall.
class Shrine {
  static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static readonly is: WalkedStructure = { size: [40, 24], rooms: [
    { id: 'court', outline: this.box(2, 2, 16, 16), hole: this.box(6, 6, 8, 8) },
    { id: 'shrine', outline: this.box(7, 7, 6, 6) },
    { id: 'hall', outline: this.box(19, 2, 8, 8) }, { id: 'store', outline: this.box(19, 11, 8, 7) },
    { id: 'cellar', floor: -1, outline: this.box(30, 2, 6, 6) }],
  ways: [{ id: 'step', a: 'court', b: 'shrine', mouth: [this.box(9, 12.5, 2, 2)] },
    { id: 'gate', a: 'court', b: 'hall', mouth: [this.box(17.5, 4, 2, 2)] },
    { id: 'hatch', a: 'hall', b: 'store', mouth: [this.box(22, 9.5, 1, 2)], state: 'hidden' },
    { id: 'stair', a: 'hall', b: 'cellar', mouth: [this.box(26.5, 3, 2, 2), this.box(35.5, 3, 2, 2)] },
    { id: 'out', a: 'court', mouth: [this.box(8, 17.5, 2, 2)] }] };
  static wrong(but: Partial<WalkedStructure>): string[] { return StructureWalked.wrong({ ...this.is, ...but }); }
  // The same with one of its ways another way.
  static way(id: string, but: Partial<WalkedStructure['ways'][number]>): string[] {
    return this.wrong({ ways: this.is.ways.map(w => w.id === id ? { ...w, ...but } : w) });
  }
}
describe('a building walked', () => {
  it('is true where its ways go through its walls from room to room, and nothing else does', () => {
    expect(Shrine.wrong({})).toEqual([]);
  });
  it('is not where a way stops short, or runs through a third room, or goes to none', () => {
    expect(Shrine.way('gate', { mouth: [Shrine.box(17.5, 4, 1, 2)] })).toEqual([
      'gate is not open in the drawing from court to hall']);
    expect(Shrine.way('gate', { mouth: [Shrine.box(17.5, 9, 2, 3)] })).toContain(
      'The drawing has a way between court and hall and store that there is not');
    expect(Shrine.way('gate', { b: 'tower' })).toEqual(['gate goes to tower, and there is no such room']);
  });
  it('is not where one room runs into the next', () => {
    const rooms = Shrine.is.rooms.map(r => r.id === 'store' ? { ...r, outline: Shrine.box(19, 10, 8, 8) } : r);
    expect(Shrine.wrong({ rooms })).toContain('hall and store are drawn as one room');
  });
  it('has a hole in a wall for a way, or something standing in it', () => {
    const breaches = [Shrine.box(17.5, 13, 2, 2)];
    expect(Shrine.wrong({ breaches })).toEqual(['The drawing has a way between court and store that there is not']);
    expect(Shrine.wrong({ breaches, fixtures: [{ at: [17.5, 13, 2, 2] }] })).toEqual([]);
  });
  it('has no way open that has fallen', () => {
    expect(Shrine.way('gate', { state: 'fallen' })).toEqual([]);
    expect(Shrine.way('gate', { state: 'fallen', mouth: [] })).toEqual([]);
  });
});
describe('a floor walked as it is painted', () => {
  const plan = FloorPlanner.plan(Floors.asked(52), BathHouse.book);
  it('has a way that goes over another, and nobody turns from the one to the other there', () => {
    expect(plan.ways.some(w => w.over.length)).toBe(true);
    expect(PlanWalked.wrong(plan)).toEqual([]);
    // The same drawing, of ways that are said to meet.
    expect(PlanWalked.wrong({ ...plan, ways: plan.ways.map(w => ({ ...w, over: [] })) })).not.toEqual([]);
  });
  it('is true of so much of it as is known', () => {
    const known = PlanKnown.of(plan, { rooms: new Set(plan.rooms.slice(0, 3).map(r => r.id)), leaving: new Set(['up']),
      ways: new Set(plan.ways.map(w => w.id)) });
    expect(known.ways.some(w => w.open !== undefined)).toBe(true);
    expect(PlanWalked.wrong(known)).toEqual([]);
  });
});
