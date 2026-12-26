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
});
