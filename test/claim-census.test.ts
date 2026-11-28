import { describe, expect, it } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ClaimCensus } from './support/claim-census';

// What the authored adventures claim and do not write (OR-2351, see ClaimLint): a lesson that changes no repertoire
// or knowledge, an "I will" asked for that the world does not keep. Counted over every authored adventure and held to
// a baseline that may only fall: one mended leaves it (written again with KYRIE_CLAIMS_WRITE=1, and said so), none is
// added. Every adventure loaded whole (about thirty seconds): CI's suite and the night's (test/lanes.json).
const path = join(import.meta.dir, 'claim-census.baseline.json');
describe('the claims the adventures write', () => {
  it('adds none to the authored adventures, and one mended leaves the baseline', async () => {
    const now = await ClaimCensus.all();
    if (process.env.KYRIE_CLAIMS_WRITE === '1') {
      writeFileSync(path, `${JSON.stringify({ about: 'Acts whose claims are not written, by adventure (OR-2351; '
        + 'test/claim-census): a ratchet that may only fall', works: now }, null, 1)}\n`);
    }
    const kept = (JSON.parse(readFileSync(path, 'utf8')) as { works: Record<string, string[]> }).works;
    for (const work of new Set([...Object.keys(now), ...Object.keys(kept)])) {
      const was = kept[work] ?? [], is = now[work] ?? [];
      expect([work, is.filter(x => !was.includes(x))]).toEqual([work, []]);
      expect([work, was.filter(x => !is.includes(x))]).toEqual([work, []]);
    }
  }, 120000);
});
