import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanBuilt, type FloorPlan } from '../src/index';
import { BathHouse } from './use-book';

// What PlanBuilt says of a small house, as it was laid out and as somebody spoiled it. Two hundred floors made by
// chance are looked at in test/floors-built.test.ts.
class Marred {
  static readonly plan = FloorPlanner.plan({ seed: 'house', made: 'built', age: 0, wet: 0, leaving: [],
    places: [{ id: 'hall', at: [0, 0], use: 'spring', shape: 'square' }, { id: 'cell', at: [1, 0], use: 'changing' }],
    ways: [{ id: 'door', a: 'hall', b: 'cell', kind: 'door' }] }, BathHouse.book);
  static wrong(change: (p: FloorPlan) => void): string {
    const p = structuredClone(this.plan);
    change(p);
    return PlanBuilt.wrong(p, BathHouse.book).join('; ');
  }
  static thing(p: FloorPlan, kind: string): FloorPlan['fixtures'][number] { return p.fixtures.find(f => f.kind === kind)!; }
}
describe('what must hold of a plan as a place', () => {
  it('is said in words where it does not', () => {
    expect(Marred.wrong(() => { /* as it was drawn */ })).toBe('');
    expect(Marred.wrong(p => { const f = Marred.thing(p, 'altar'); f.at = [p.rooms[0]!.at[0] - 1, f.at[1] + 1, f.at[2], f.at[3]]; }))
      .toMatch(/altar in hall stands in its wall.*off its middle/);
    expect(Marred.wrong(p => { p.fixtures = p.fixtures.filter(f => f !== Marred.thing(p, 'brazier')); }))
      .toContain('has a light on one side');
    expect(Marred.wrong(p => { const s = p.ways[0]!.squares[0]!; p.fixtures.push({ kind: 'crate', room: 'hall',
      at: [s % p.width, Math.floor(s / p.width), 1, 1], facing: 1 }); })).toContain('The crate in hall stands in a doorway');
    expect(Marred.wrong(p => { p.ways.push({ ...p.ways[0]!, id: 'other' }); }))
      .toContain('The doors of door and other touch in hall');
    // The cell begins a tenth of a square above the corridor that comes into it.
    expect(Marred.wrong(p => {
      const { outline } = p.rooms[1]!, top = Math.floor(p.ways[0]!.squares[0]! / p.width) - 0.1;
      p.rooms[1]!.outline = outline.map(([x, y]) => [x, Math.max(y, top)]);
    })).toContain('steps by 0.10');
    expect(Marred.wrong(p => { const f = Marred.thing(p, 'bed'); f.facing = (f.facing + 2) % 4 as 0; })).toContain('against no wall');
  });
});
