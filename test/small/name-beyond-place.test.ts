import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { Draw } from '../../src/world/land/draw';
import { Parties } from '../../src/world/parties';

// A kind whose name says a power its first levels have not is met only at a level up to the name (Species.least;
// OR-11694: "the beloved lich" stood on the second level of s0's barrow, one lich of the third level).
describe('a party composed for a place', () => {
  const met = (habitat: string, challenge: number) => {
    const living = Parties.eligible([habitat]);
    return Array.from({ length: 300 }, (_, i) =>
      Parties.compose({ habitats: [habitat], challenge, draw: new Draw(`named:${i}`), company: 2, living }))
      .flatMap(p => p?.members ?? []);
  };
  it('holds no lich and no vampire weaker than the name, and does hold one where the place is as bad as that', () => {
    for (const [kind, habitat] of [['lich', 'barrow'], ['vampire', 'ruin']] as const) {
      const least = Canon.creature(kind).least!;
      const of = (danger: number) => met(habitat, danger).filter(m => m.species === kind);
      expect([1, 2].flatMap(of)).toEqual([]);
      const there = [6, 9].flatMap(of);
      expect(there.length).toBeGreaterThan(0);
      expect(Math.min(...there.map(m => m.level))).toBeGreaterThanOrEqual(least);
    }
  });
  // Hounds drawn in the lich's stead had sent off the skeletal hounds of a later room, and with them what the
  // shrine-keeper tells of the level (a club, for bones).
  it('leaves to the other rooms the kinds they are written for, where one is drawn in another\'s stead', () => {
    const drawn = (i: number, written?: string[]) => Parties.compose({ habitats: ['barrow'], challenge: 2, company: 2,
      draw: new Draw(`named:${i}`), living: Parties.eligible(['barrow']), written })?.members.map(m => m.species) ?? [];
    const all = Array.from({ length: 300 }, (_, i) => i), kinds = [...new Set(all.flatMap(i => drawn(i)))];
    // Only what is drawn again heeds them: every other party is the same with them as without.
    const moved = all.filter(i => drawn(i, kinds).join() !== drawn(i).join());
    expect(moved.length).toBeGreaterThan(0);
    expect(moved.length).toBeLessThan(30);
    expect(moved.flatMap(i => drawn(i, kinds)).filter(k => kinds.includes(k))).toEqual([]);
  });
});
