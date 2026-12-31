import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanBuilt, PlanChecks, PlanTurn, type FloorPlan, type PlanAsked } from '../src/index';
import { Floors } from './floors';
import { BathHouse } from './use-book';

// What holds of every plan, whatever is asked for: each way can be walked from room to room, no two rooms touch, no way
// goes through another room, and nothing stands before a door or is drawn as a thing to be found that is not there.
describe('a floor laid out', () => {
  const asked = Array.from({ length: 12 }, (_, n) => Floors.asked(n + 5));
  const plans = asked.map(a => FloorPlanner.plan(a, BathHouse.book));
  it('can be walked as it was asked for, however far apart its rooms are', () => {
    expect(plans.flatMap((p, n) => PlanChecks.wrong(p).map(w => `${n}: ${w}`))).toEqual([]);
    expect(plans.flatMap(p => PlanBuilt.wrong(p, BathHouse.book))).toEqual([]);
    expect(plans.every((p, n) => p.rooms.length === asked[n]!.places.length && p.ways.length === asked[n]!.ways.length
      && p.leaving.length === 3)).toBeTrue();
    const far = asked.flatMap(a => {
      const cells = new Map(a.places.map(p => [p.id, p.at]));
      return a.ways.filter(w => {
        const [p, q] = [cells.get(w.a)!, cells.get(w.b)!];
        return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1;
      });
    });
    // Most of them are between rooms that are not neighbours, and some cannot be had without going over another.
    expect(far.length).toBeGreaterThan(25);
    expect(plans.filter(p => p.ways.some(w => w.over.length)).length).toBeGreaterThan(0);
  });
  it('is the same whenever it is asked for, and another for another seed', () => {
    expect(FloorPlanner.plan(Floors.asked(12), BathHouse.book)).toEqual(plans[7]!);
    expect(FloorPlanner.plan({ ...Floors.asked(12), seed: 'another' }, BathHouse.book)).not.toEqual(plans[7]!);
  });
  it('is the same plan turned a quarter round, and itself again after four', () => {
    const turned = PlanTurn.of(plans[11]!);
    expect(PlanChecks.wrong(turned)).toEqual([]);
    expect([turned.width, turned.height]).toEqual([plans[11]!.height, plans[11]!.width]);
    expect(PlanTurn.of(PlanTurn.of(PlanTurn.of(turned)))).toEqual(plans[11]!);
  });
  it('leads a way between any two of five rooms in a row', () => {
    const ids = [...'abcde'];
    const ways = ids.flatMap((a, i) => ids.slice(i + 1).map(b => ({ id: a + b, a, b, kind: 'passage' as const })));
    const row: PlanAsked = { seed: 'row', made: 'cut', age: 0, wet: 0, ways, leaving: [],
      places: ids.map((id, i) => ({ id, at: [i, 0] })) };
    expect(PlanChecks.wrong(FloorPlanner.plan(row, BathHouse.book))).toEqual([]);
  });
  it('refuses what is no floor', () => {
    const one = Floors.asked(3), nowhere = [{ id: 'w', a: 'r0', b: 'nowhere', kind: 'door' as const }];
    expect(() => FloorPlanner.plan({ ...one, ways: nowhere }, BathHouse.book)).toThrow('goes to nowhere');
    expect(() => FloorPlanner.plan({ ...one, places: one.places.map(p => ({ ...p, at: [0, 0] })) }, BathHouse.book))
      .toThrow('have one cell');
    expect(() => FloorPlanner.plan({ ...one, places: one.places.map(p => ({ ...p, use: 'chapel' })) }, BathHouse.book))
      .toThrow('Nothing says what a room is that is for chapel');
    expect(FloorPlanner.plan({ ...one, places: [], ways: [], leaving: [] }, BathHouse.book).rooms).toEqual([]);
  });
});
class Marred {
  static readonly plan = FloorPlanner.plan(Floors.asked(5), BathHouse.book);
  static wrong(change: (p: FloorPlan) => void): string {
    const p = structuredClone(this.plan);
    change(p);
    return PlanChecks.wrong(p).join('; ');
  }
}
describe('what must hold of a plan', () => {
  it('is said in words where it does not', () => {
    expect(Marred.wrong(() => { /* as it was drawn */ })).toBe('');
    expect(Marred.wrong(p => { p.ways[0]!.squares.splice(2, 1); })).toContain('is broken off');
    expect(Marred.wrong(p => { p.ways[0]!.squares.pop(); })).toContain('does not go from');
    expect(Marred.wrong(p => { p.rooms[1]!.squares.push(p.rooms[0]!.squares.at(-1)! + 1); })).toContain('touches');
    expect(Marred.wrong(p => { p.fixtures[0] = { ...p.fixtures[0]!, kind: 'chest', of: undefined }; }))
      .toContain('nothing of the world');
    expect(Marred.wrong(p => { p.fixtures.push({ kind: 'rubble', room: 'r0', at: p.rooms[0]!.at, facing: 1 }); }))
      .toContain('stands in something');
    expect(Marred.wrong(p => { p.doors[0]!.square = 0; })).toContain('hangs in no wall');
    expect(Marred.wrong(p => { p.leaving[0]!.room = 'r1'; })).toMatch(/does not leave|leaves through/);
  });
});
