import { describe, expect, it } from 'bun:test';
import { WatchedSpecs } from '../../scripts/watched-specs';
import { WatchedSum } from '../../scripts/watched';

// What the specs' own play breaches, summed (scripts/watched.ts): the same fault met in two worlds is one line, by how
// many specs met it, and what the watch itself could not read is said apart, never as nothing found.
describe('every press the specs make, watched', () => {
  it('counts one fault once, whatever the world calls who it is of', () => {
    const said = WatchedSum.said([
      { spec: 'a', world: 's0', presses: 1 }, { spec: 'b', world: 's4', presses: 1 },
      { spec: 'a', world: 's0', kind: 'untold', act: 'go', said: 'region__s1_ulf gone, 12 coin | told: "Dry."' },
      { spec: 'b', world: 's4', kind: 'untold', act: 'go', said: 'region__w8_ann gone, 3 coin | told: "Wet."' },
      { spec: 'b', world: 's4', fault: 'no place' }]);
    expect(said).toContain('2 presses watched in 2 specs: 2 breaches, 1 the watch could not read');
    expect(said).toContain('2 in    2 specs  untold: … gone, N coin | told: "…"');
  });
  it('says how often each rule of the aim answered, over every part, and which never did', () => {
    const said = WatchedSum.said([{ spec: '', world: '', rules: { step: 3, safe: 1 } },
      { spec: '', world: '', rules: { step: 2 } }]);
    expect(said).toContain('step 5, safe 1');
    expect(said).toMatch(/never: threat, .*unseeing/);
  });
  it('parts the specs that play evenly, each in one part, this one in none', () => {
    const parts = [1, 2, 3].map(n => WatchedSpecs.part(n, 3)), all = parts.flat();
    expect([new Set(all).size === all.length, all.includes('test/small/gold-undone.test.ts'),
      all.includes('test/small/watched.test.ts')]).toEqual([true, true, false]);
  });
});
