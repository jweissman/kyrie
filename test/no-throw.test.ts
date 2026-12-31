import { describe, expect, it } from 'bun:test';
import { ActScan } from './support/act-scan';

// The hard scan: no reachable act throws (the owner, 30 November;
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)), on s0, the reference
// game's world (its town, its woods and the barrow under them), and on s4, a census seed (where the deep's newcomers
// met the pump's dwellers, OR-1950). Each world installed whole, a lit warrior stood in every place holding every means
// its acts need, the rows presented at each and each distinct act performed once and undone (ActScan): no two offers of
// one public id, no offer pruned, no throw. An act is performed once over the two: s4 presents every place's acts, and
// performs those of a kind (its schema) that s0 has not. Some minutes: CI's suite and the night's (test/lanes.json);
// its fragment is test/small/act-scan.
describe('no reachable act throws', () => {
  const done = new Set<string>();
  for (const [seed, least] of [['s0', 100], ['s4', 20]] as const) {
    it(`presents every place's acts and performs each, and none collides, is pruned or throws, on ${seed}`, async () => {
      const j = await ActScan.life(seed);
      ActScan.screens = false;
      const r = await ActScan.scan(j, undefined, true, done);
      console.log(`${seed}: ${r.places} places, ${r.kinds.length} kinds of act, ${r.performed} performed, ${
        r.passed} done before`);
      r.kinds.forEach(k => done.add(k));
      expect(ActScan.said(r.found)).toEqual([]);
      expect(r.gone).toEqual([]);
      expect(r.places).toBeGreaterThan(300);
      expect(r.performed).toBeGreaterThan(least);
    }, 900000);
  }
});
