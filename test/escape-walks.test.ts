import { describe, expect, it } from 'bun:test';
import { EscapeWalks, type Condition } from './support/escape-walks';

// Walkers that regress escapes (the owner, 30 November;
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)): each condition
// doc/architecture/rca/escapes.json seeks (two means of one act held at its place, a host with two beds, a second band
// beside a first, a life's gold followed from its start) made in s0 and s4, installed whole, and played on from by the
// gold-follower, the wanderer and the adversary through the runner: no throw, no collision or prune, no hard lock
// (nothing left to do, or the same lead round). A few minutes: CI's suite and the night's (test/lanes.json).
const made = new Map<string, Condition[]>();
describe('the escape walkers', () => {
  it('names a walker for every condition the escapes seek', () => {
    for (const e of EscapeWalks.escapes()) {
      if (e.seek) { expect(Object.keys(EscapeWalks.seekers)).toContain(e.seek); }
    }
  });
  for (const seed of ['s0', 's4']) {
    it(`walks on from every escape's condition on ${seed}, and meets no throw, collision or hard lock`, async () => {
      const walked = await EscapeWalks.walk(await EscapeWalks.lives(seed));
      for (const w of walked) { made.set(w.condition.seek, [...made.get(w.condition.seek) ?? [], w.condition]); }
      const known = EscapeWalks.said(walked).filter(f => !EscapeWalks.unknown(walked).includes(f));
      if (known.length) { console.log(`known (${EscapeWalks.known.map(k => k.row).join(', ')}):\n${known.join('\n')}`); }
      expect(EscapeWalks.unknown(walked)).toEqual([]);
    }, 900000);
  }
  it('made every condition somewhere', () => {
    for (const seek of Object.keys(EscapeWalks.seekers)) { expect(made.get(seek)?.length ?? 0).toBeGreaterThan(0); }
  });
});
