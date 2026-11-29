import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { InertCensus } from './support/inert-census';

// Acts that change nothing that matters, over every authored adventure (AU-56; the kinds and the lint's advice on a
// fragment: test/small/inert-acts). Held to a baseline that can only fall. Out of test/small (the owner, 24 November:
// no file there over ten seconds): reading the 43 campaigns whole is about 16 s of loading and half a second of census.
const kept = JSON.parse(readFileSync(join(import.meta.dir, 'small', 'inert-acts.baseline.json'), 'utf8')) as
  { works: Record<string, string[]> };
describe('acts that change nothing that matters, in every authored adventure', () => {
  it('adds none to the authored adventures, and one mended leaves the baseline', async () => {
    const now = await InertCensus.all();
    for (const work of new Set([...Object.keys(now), ...Object.keys(kept.works)])) {
      const was = kept.works[work] ?? [], is = now[work] ?? [];
      expect([work, is.filter(x => !was.includes(x))]).toEqual([work, []]);
      expect([work, was.filter(x => !is.includes(x))]).toEqual([work, []]);
    }
    // Every authored adventure read whole: about 30 s on CI's runners, where 30 s had timed it out twice (the landing
    // gate, then main's run of 6f7b5a9a5), its answer the same.
  }, 90000);
});
