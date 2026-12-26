import { afterAll, describe, expect, it } from 'bun:test';
import { CountryCache } from '../src/campaign/country-cache';
import { ModuleBundle } from '../src/campaign/module-bundle';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import type { Campaign } from '../src/campaign/campaign';
import { Content } from '../src/content';
import { PlaySession } from '../src/session/play-session';
import { RoomShelf } from './support/room-shelf';

// Two lives in one prepared country, kept as rooms (OR-7740; CountryCache, RoomCountries): what joins one of them, as
// it comes in or long after, is its own, kept once beside its file (RoomInstalls, OR-12121), and never the country's
// nor the other's. The fells are the country, and the outlaws' hold and folk what joins (as in test/small/
// country-checked).
const source = NodeBundleSource.shared, seed = 'room-lives', shelf = new RoomShelf();
async function outlaws(campaign: Campaign, id: string) {
  const { modules } = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', source,
    Content.vocabulary(), seed);
  await campaign.install(modules.find(m => m.id === id)!, source);
}
const text = (c: Campaign) => JSON.stringify(c.save(true));
const names = (c: Campaign) => c.installed.filter(id => /^fell[HF]/.test(id));
describe('two lives kept in one country', () => {
  afterAll(() => shelf.clear());
  it('have each what joined it, before it was first kept and after it was taken up again', async () => {
    const countries = new CountryCache();
    const fells = await PlaySession.start('test/fixtures/fells/campaign.json', seed, source);
    countries.keep('fells', fells.campaign);
    const life = async () => (await countries.take('fells', () => Promise.resolve([])))!.campaign;
    const a = await life(), b = await life(), prepared = a.cameInto!;
    expect([b.cameInto === prepared, fells.campaign.cameInto === prepared]).toEqual([true, true]);
    // One has the hold as it comes in, the other nothing.
    await outlaws(a, 'fellHold');
    await shelf.keep('a', a, await shelf.repository.country(prepared));
    const [country] = shelf.countries as [string], once = shelf.written(country);
    await shelf.keep('b', b, await shelf.repository.country(b.cameInto!));
    const [hold] = shelf.installed as [string];
    expect(shelf.files).toEqual(['a.json', 'b.json', country, hold]);
    expect([country, hold, 'b.json'].map(f => /fellHold/.test(shelf.text(f)))).toEqual([false, true, false]);
    expect(shelf.own('a.json')).toEqual([]);
    // Taken up from the files, the first is given the folk as well: it is as one never put down, and what it has now is
    // written in place of what it had.
    const again = await shelf.opened('a');
    expect(text(again.campaign)).toBe(text(a));
    for (const c of [again.campaign, a]) { await outlaws(c, 'fellFolk'); }
    await shelf.keep('a', again.campaign, again.country);
    const [a2, b2] = [await shelf.opened('a'), await shelf.opened('b')];
    expect([text(a2.campaign) === text(a), text(b2.campaign) === text(b)]).toEqual([true, true]);
    expect([names(a2.campaign), names(b2.campaign)]).toEqual([['fellHold', 'fellFolk'], []]);
    const offered = (c: Campaign) => c.offered().map(o => o.id);
    expect([offered(a2.campaign), offered(b2.campaign)]).toEqual([offered(a), offered(b)]);
    expect([shelf.own('a.json'), shelf.installed.length, shelf.installed.includes(hold)]).toEqual([[], 1, false]);
    expect([shelf.countries, shelf.written(country)]).toEqual([[country], once]);
    // And a country gone from beside its rooms is put back by the next life begun in it, the same.
    shelf.remove(country);
    await shelf.repository.country(prepared);
    expect([shelf.countries, text((await shelf.opened('b')).campaign) === text(b)]).toEqual([[country], true]);
  }, 30000);
});
