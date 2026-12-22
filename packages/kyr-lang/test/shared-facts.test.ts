import { describe, expect, it } from 'bun:test';
import { SharedFacts } from '../src/shared-facts';

// One relation's facts in a world, shared with the world it was forked from and written without copying what it
// shares (OR-8437), read and iterated as the map copied at every fork would be: the same entries, in the same order (a
// key set again kept where it stands, one deleted and set again last, new keys after those before them), whatever is
// set or deleted on either side of a fork, through chains and trees of forks, and past the writes after which it is
// made whole again; read whole at once (list) as it iterates, and what was written since another sharing its base
// (written) the only keys whose values the two may differ in. And a write to a fork of a large map copies none of it.
describe('shared facts', () => {
  it('hold, in order, what a map copied at every fork holds', () => {
    const draws = new Draws(11), rand = draws.next.bind(draws);
    const was = [SharedFacts.few, SharedFacts.share];
    SharedFacts.few = 5; SharedFacts.share = 2;
    try {
      for (let round = 0; round < 40; round++) {
        let pairs: [Map<string, number>, Map<string, number>][] = [[new SharedFacts(), new Map()]];
        for (let step = 0; step < 300; step++) {
          const i = rand(pairs.length), [f, m] = pairs[i]!, op = rand(10), key = `k${rand(24)}`;
          if (op < 2) {
            pairs.push([SharedFacts.of(f), new Map(m)]);
            if (pairs.length > 6) { pairs = pairs.slice(1); }
          } else if (op < 7) { f.set(key, step); m.set(key, step); } else {
            expect(f.delete(key)).toBe(m.delete(key));
          }
          for (const [g, n] of pairs) {
            expect([...g.entries()]).toEqual([...n.entries()]);
            // Read whole at once as its entries list it; and every key not among what was written since another
            // sharing its base holding the same value in both (OR-9363: World.placed reads only those).
            expect((g as SharedFacts<number>).list()).toEqual([...n.entries()]);
            for (const [h] of pairs) {
              const written = (g as SharedFacts<number>).written(h);
              for (const [k, v] of written ? n : []) { if (!written!.has(k)) { expect(h.get(k)).toBe(v); } }
            }
            expect([...g.keys()]).toEqual([...n.keys()]);
            expect(g.size).toBe(n.size);
            expect(g.get(key)).toBe(n.get(key));
            expect(g.has(key)).toBe(n.has(key));
          }
        }
      }
    } finally { [SharedFacts.few, SharedFacts.share] = was as [number, number]; }
  });
  it('write a move into a fork of a large relation without copying it', () => {
    const big = new SharedFacts<number>();
    for (let n = 0; n < 200_000; n++) { big.set(`p${n}`, n); }
    const fork = SharedFacts.of(big), started = performance.now();
    for (let n = 0; n < 1_000; n++) { fork.delete(`p${n}`); fork.set(`p${n}`, -n); }
    expect(performance.now() - started).toBeLessThan(50);
    expect(fork.get('p3')).toBe(-3);
    expect(big.get('p3')).toBe(3);
    expect(fork.size).toBe(big.size);
  });
});
// A seeded linear-congruential draw, the same sequence every run.
class Draws {
  constructor(private seed: number) {}
  next(n: number): number { this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff; return this.seed % n; }
}
