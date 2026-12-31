import { describe, expect, it } from 'bun:test';
import { PlaySession } from '../../src/session/play-session';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PlayerView } from '../../src/presentation/player-view';
import { Digest } from '../../src/session/digest';
import { Played } from '../support/played';
import { gcAndSweep, heapStats } from 'bun:jsc';
import { TextHash } from 'kyr-lang';
import { CountryCache } from '../../src/campaign/country-cache';
import { CountryWritings } from '../../src/world/country-writings';
import type { Region } from '../../src/world/region-writer';

// A save writes the campaign's action schemas once (MT-27): they are its module's actions, the very records, and it
// had written them twice, a sixth of it (2.2 MB of iscoed's 12.9 MB checkpoint). Opened again, the game is the game
// it was: its canonical record and its digest, and the same commands played on in both come out alike.
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }, { name: 'Bran', raceId: 'human', classId: 'warrior' }];
const begun = () => PlaySession.start('test/fixtures/ford-road/campaign.json', 'schemas-once', NodeBundleSource.shared,
  party);
const first = (s: PlaySession) => PlayerView.choices(s.campaign)[0]!.choice.id;
describe('a save', () => {
  // One game for the two that read what a save holds: each does an act of its own, and neither asks where it began.
  let read: ReturnType<typeof begun> | undefined;
  it('writes the schemas once, and opens as the game it was', async () => {
    const s = await begun();
    for (let i = 0; i < 3; i++) { await Played.perform(s, first(s)); }
    const checkpoint = s.checkpoint(), text = JSON.stringify(checkpoint);
    expect(checkpoint.save.schemas).toBe('actions');
    expect(checkpoint.save.definition && 'schemas' in checkpoint.save.definition).toBe(false);
    expect(s.campaign.schemaList.length).toBeGreaterThan(0);
    const r = PlaySession.resume(JSON.parse(text) as typeof checkpoint, { owned: true, trusted: true });
    expect(r.campaign.schemaList.map(o => o.id)).toEqual(s.campaign.schemaList.map(o => o.id));
    expect(r.canonical()).toBe(s.canonical());
    for (let i = 0; i < 3; i++) {
      const command = first(s);
      expect(first(r)).toBe(command);
      await Played.perform(s, command); await Played.perform(r, command);
      expect(Digest.of(r.campaign)).toBe(Digest.of(s.campaign));
    }
  });
  it('written out at once, gives the one definition from save to save (the page keeps its world by it)', async () => {
    const s = await (read ??= begun());
    const a = s.campaign.save(true, true).definition;
    await Played.perform(s, first(s));
    expect(s.campaign.save(true, true).definition).toBe(a);
  });
  // And read back, it holds each fact once (OR-10681): the module's own first facts that are still so are the world's,
  // as the list the state keeps is. Each had been three, and every name in them a string of its own (SharedStrings).
  it('read back, holds each of its facts once', async () => {
    const s = await (read ??= begun());
    await Played.perform(s, first(s));
    const text = JSON.stringify(s.checkpoint());
    const save = JSON.parse(text) as ReturnType<PlaySession['checkpoint']>;
    const r = PlaySession.resume(save, { owned: true, trusted: true });
    const held = (c: PlaySession['campaign']) => {
      const facts = new Set(c.world.view.relations);
      const still = c.module.initial.filter(x => x.kind === 'assert' && c.world.test(x.call));
      return [still.length, still.filter(x => x.kind === 'assert' && facts.has(x.call)).length];
    };
    const [still, same] = held(r.campaign);
    expect(still).toBeGreaterThan(0);
    expect(same).toBe(still!);
    expect(still).toBe(held(s.campaign)[0]!);
    expect(r.canonical()).toBe(s.canonical());
    expect(JSON.stringify(r.checkpoint())).toBe(text);
  });
});
// Nor does a page hold twice the files its country is written in, as drawn and as a life came into it (OR-10681).
describe('a country\'s files, kept as drawn and as a life came into it', () => {
  it('hold once the text the two say alike, each as it was written', async () => {
    const text = 'the old woods '.repeat(900_000), region = {} as Region;
    const kept = (key: string) => JSON.stringify({ key, value: { 'region.kyr': text, 'company.kyr': key } });
    const files = new Map(['drawn', 'come into'].map(k => [`-writings-files-${TextHash.of(k)}`, kept(k)]));
    const by = new CountryCache({ content: '', read: () => Promise.resolve(undefined), readNow: k => files.get(k) });
    const writings = new CountryWritings<Record<string, string>>('files', x => ({ ...x }));
    const took = (key: string) => writings.take(by, key, region, () => { throw new Error('written again'); });
    const heap = () => { gcAndSweep(); return heapStats().heapSize; };
    // What the specs before it left in the process is freed first, over as many tasks as that takes: freed between the
    // readings, it had been taken from what the files hold (CI, 28 December: 0.8 MB less than none, some 3 MB freed).
    // The text is several times that.
    let began = heap();
    for (let i = 0, last = Infinity; i < 20 && last - began > 65_536; i++) {
      last = began;
      await Bun.sleep(1);
      began = heap();
    }
    const drawn = took('drawn'), one = heap() - began, come = took('come into');
    const two = heap() - began;
    expect(one).toBeGreaterThan(text.length / 2);
    expect(two).toBeLessThan(one * 1.2);
    expect([drawn, come]).toEqual([{ 'region.kyr': text, 'company.kyr': 'drawn' },
      { 'region.kyr': text, 'company.kyr': 'come into' }]);
  });
});
