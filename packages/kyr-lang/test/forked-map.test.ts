import { describe, expect, it } from 'bun:test';
import { ForkedMap } from '../src/forked-map';

// A map forked often and written little between forks (a world's facts by name, its stamps: OR-4881) reads as the map
// copied at every fork would: the same entries, in the same order, whatever is set or deleted on either side of a
// fork, through chains and trees of forks, past the few it keeps apart before it is made whole again, and past the
// reads after which it is.
describe('a forked map', () => {
  it('holds, in order, what a map copied at every fork holds', () => {
    const draws = new Draws(7), rand = draws.next.bind(draws);
    const was = [ForkedMap.few, ForkedMap.reads];
    ForkedMap.few = 6; ForkedMap.reads = 40;
    try {
      for (let round = 0; round < 40; round++) {
        let pairs: [ForkedMap<string, number>, Map<string, number>][] = [[new ForkedMap(), new Map()]];
        for (let step = 0; step < 300; step++) {
          const i = rand(pairs.length), [f, m] = pairs[i]!, op = rand(10), key = `k${rand(24)}`;
          if (op < 2) {
            pairs.push([f.fork(), new Map(m)]);
            if (pairs.length > 6) { pairs = pairs.slice(1); }
          } else if (op < 7) { f.set(key, step); m.set(key, step); } else {
            expect(f.delete(key)).toBe(m.delete(key));
          }
          for (const [g, n] of pairs) {
            expect([...g.entries()]).toEqual([...n.entries()]);
            expect(g.size).toBe(n.size);
            expect(g.get(key)).toBe(n.get(key));
            expect(g.has(key)).toBe(n.has(key));
          }
        }
      }
    } finally { [ForkedMap.few, ForkedMap.reads] = was as [number, number]; }
  });
});
// A seeded linear-congruential draw, the same sequence every run.
class Draws {
  constructor(private seed: number) {}
  next(n: number): number { this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff; return this.seed % n; }
}
