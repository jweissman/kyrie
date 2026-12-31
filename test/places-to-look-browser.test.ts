import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { Ratchets } from '../scripts/ratchet-ledger';
import { Looks } from '../scripts/looks/looks';
import { LooksCensus } from '../scripts/looks/looks-census';

// What there is to look at on a page, in every dress, only falls (DR-631, OR-13797): the five pages read as they are
// drawn (scripts/looks/looks-census), and each count held by its ratchet.
describe.skipIf(!process.env.KYRIE_BROWSER)('the places to look on a page', () => {
  let site = '';
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-looks-'));
    await SiteBuild.site(site, {});
  }, 300000);
  afterAll(async () => { await rm(site, { recursive: true, force: true }); });
  it('in every dress, on five pages at a desk and on a phone, are no more than are held', async () => {
    const all = await LooksCensus.read(site);
    expect(all.length).toBe(20);
    expect(all.filter(l => !l.lines.length || !l.wait).map(l => `${l.page} ${l.dress} ${l.size}`)).toEqual([]);
    expect(Looks.over(Looks.counts(all), Ratchets.group('looks'))).toEqual([]);
  }, 300000);
});
