import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { WorldStarters } from '../../scripts/world-starters';

// The spec files that start a whole world are held to fall (OR-7494; test/world-starters.json): a behaviour is proved
// on a fragment with its horizon, or in its package, and a whole world is started only for what only a whole world
// proves.
describe('the spec files that start a whole world', () => {
  it('are no more than the count kept', () => {
    const kept = (JSON.parse(readFileSync('test/world-starters.json', 'utf8')) as { count: number }).count;
    const now = WorldStarters.list().length;
    if (now < kept) { console.log(`  ${now} spec files start a whole world, fewer than ${kept}: lower test/world-starters.json`); }
    expect(now).toBeLessThanOrEqual(kept);
  });
  it('are read by what they call: a helper that starts none is not a start', () => {
    const w = new WorldStarters();
    expect(w.starts('test/small/tiny-costs.test.ts')).toBe(false);
    expect(w.starts('test/no-lead-round.test.ts')).toBe(true);
  });
});
