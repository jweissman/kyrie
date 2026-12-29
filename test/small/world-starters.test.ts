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
    expect(w.starts('test/small/expedition-hands.test.ts')).toBe(false);
    expect(w.starts('test/alone-told.test.ts')).toBe(true);
    expect(w.starts('test/one-menu-census.test.ts')).toBe(true);
  });
  it('are read where the automated player or a reach walk begins one (OR-9565)', () => {
    const w = new WorldStarters();
    expect([w.starts('test/rule-wakeups.test.ts'), w.starts('test/quiet-watches.test.ts')]).toEqual([true, true]);
  });
  it('are read by a helper’s code, not its comments: the howe’s own module starts no world (OR-9510)', () => {
    // HoweAlone's note of the drawn country's `Howe.town` had marked every spec on the situation alone.
    expect(new WorldStarters().starts('test/bound-howe-week.test.ts')).toBe(false);
  });
});
