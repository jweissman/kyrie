import { describe, expect, it } from 'bun:test';
import { WorldStarters } from '../../scripts/world-starters';
import kept from '../../ratchets.json';

// The spec files that start a whole world are held to fall (OR-7494; ratchets.json): a behaviour is proved
// on a fragment with its horizon, or in its package, and a whole world is started only for what only a whole world
// proves.
describe('the spec files that start a whole world', () => {
  it('are no more than the count kept', () => {
    const limit = kept['world-starters'].value;
    const now = WorldStarters.list().length;
    if (now < limit) { console.log(`  ${now} spec files start a whole world, fewer than ${limit}: run bun scripts/ratchets.ts update`); }
    expect(now).toBeLessThanOrEqual(limit);
  });
  it('are read by what they call: a helper that starts none is not a start', () => {
    const w = new WorldStarters();
    expect(w.starts('test/small/tiny-costs.test.ts')).toBe(false);
    expect(w.starts('test/no-lead-round.test.ts')).toBe(true);
    expect(w.starts('test/marked-left.test.ts')).toBe(true);
  });
});
