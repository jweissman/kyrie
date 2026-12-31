import { afterAll, afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';
import { AdventureHeads } from '../src/world/adventure-heads';
import { Earned, ParseCache, SceneModules, type Module, type ParseStorage } from 'kyr-lang';
import type { Campaign } from '../src/campaign/campaign';
import { HeadDrafts } from '../src/campaign/head-drafts';
import { HeadsText } from '../src/campaign/heads-text';
import { ModuleBundle } from '../src/campaign/module-bundle';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { Content } from '../src/content';
import type { Region } from '../src/world/region-writer';
import { AssetCatalog } from '../src/cli/asset-catalog';
import { PlayTool } from '../src/cli/play-tool';
import { ConsequenceCensus, type Class, type Counted } from '../src/cli/consequence-census';
import { SpeechCensus } from '../src/cli/speech-census';
import { Itineraries } from '../src/presentation/itinerary';
import { KnownWays } from '../src/presentation/known-ways';
import { Narrator } from '../src/presentation/narrator';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenViews } from '../src/presentation/screen-views';
import { RegionIds } from '../src/region-ids';
import { ScreenModel } from '../src/ui/screen-model';

// The consequence census over the reference country (OR-2352; the critical path's fourth gate): every act of the
// player's in s0 whose words claim a change now, classed by what it writes (shared, local, private, opaque, absent:
// see ConsequenceCensus). Its counts are held to a baseline that may only improve: no class below shared grows, by
// kind or in all, and an act that claims a change and writes nothing fails at once, by its id, whatever the counts.
// The reference loop's acts (the first settlement's, the opening's) are listed first. Written again with
// KYRIE_CONSEQUENCES_WRITE=1 when a row is mended, and said so in the commit.
const path = join(import.meta.dir, 'consequence-census.baseline.json');
interface Kept { counts: Record<Class, number>; byKind: Record<string, number>; absent: string[] }
const worse: readonly Class[] = ['local', 'private', 'opaque', 'absent'];
const listed = (rows: readonly Counted[], c: Class) => rows.filter(r => r.class === c)
  .sort((a, b) => +b.loop - +a.loop || a.id.localeCompare(b.id))
  .map(r => `${r.loop ? 'loop ' : ''}${r.kinds.join(',')} ${r.id}`);
// The reference country, started once for both censuses: without its adventures' heads, which are installed below into
// copies of it.
AdventureHeads.drawing = false;
// And drawn again for the specs run after this one in its process: they had worlds with no heads and no hearsay.
afterAll(() => { AdventureHeads.drawing = true; });
const reference = PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
// The speech census over it (OR-9500): acts that address a person outside their talk, a ratchet that only falls. It
// stood at 24 (28 addressed, 13 of them the rules') before the rules' words to a person were said in the talk of
// whoever they bind (speech-1223): their 9 left it, and the 4 kept outside each say why (SpeechCensus.kept). What is
// left was the authored acts' 15, each made an act `with` its speaker, or a deed its words now say, or kept outside a
// talk with why (SpeechCensus.keptAuthored: OR-9641): none is left.
const speechMost = 0;
describe('the consequence census over the reference country', () => {
  it('holds every class below shared where it was, and fails at once on a new act of words alone', async () => {
    const { journey } = await reference;
    const rows = ConsequenceCensus.census(journey.campaign.module);
    const { byKind, ...counts } = ConsequenceCensus.counts(rows);
    if (process.env.KYRIE_CONSEQUENCES_WRITE === '1') {
      writeFileSync(path, `${JSON.stringify({ about: 'The acts of the reference country (s0) whose words claim a change '
        + 'now, by what they write (OR-2352; test/consequence-census, src/cli/consequence-census.ts): a ratchet that may '
        + 'only improve', counts, byKind, absent: rows.filter(r => r.class === 'absent').map(r => r.id).sort(),
      rows: Object.fromEntries(ConsequenceCensus.classes.map(c => [c, listed(rows, c)])) }, null, 1)}\n`);
    }
    const kept = JSON.parse(readFileSync(path, 'utf8')) as Kept;
    // It read acts (178 on 30 December), or every class would hold with nothing in it (OR-13829).
    expect(rows.length).toBeGreaterThan(100);
    expect(rows.filter(r => r.class === 'absent' && !kept.absent.includes(r.id)).map(r => r.id)).toEqual([]);
    expect(worse.filter(c => counts[c] > kept.counts[c]).map(c => `${c} ${counts[c]} > ${kept.counts[c]}`)).toEqual([]);
    expect(Object.entries(byKind).filter(([k, n]) => !k.endsWith(' shared') && n > (kept.byKind[k] ?? 0))
      .map(([k, n]) => `${k} ${n} > ${kept.byKind[k] ?? 0}`)).toEqual([]);
  }, 60000);
  it('counts no word of the rules said outside a talk without a reason, and no more said outside one than it did',
    async () => {
      const counted = SpeechCensus.counted((await reference).journey.campaign.module);
      expect(counted.filter(a => a.kernel)).toEqual([]);
      expect(counted.map(a => `${a.id}: ${a.label}`)).toEqual([]);
      expect(counted.length).toBeLessThanOrEqual(speechMost);
    }, 60000);
});

// And on it, an adventure's head (OR-9541): its places, the ways between them and its key face, installed as its
// province's installation; its whole joined later (BundleRequest.whole) leaves the world the whole alone leaves, as
// sets: every entity as declared, every fact, every actor, and as many rules, acts and lines. Here, on the reference
// country's world, which here has no heads of its own, to start no world of its own: the Long Man (a
// purse its head's steward is given by an Initially only the whole holds), Wet Drusilla (a situation its whole stages,
// bound to its exports) and Haywad (a head fitted: data/adventures/heads.json).
const base = NodeBundleSource.shared;
const read = (c: Campaign) => ({
  entities: new Set(c.module.entities.map(e => JSON.stringify(e))),
  facts: new Set([...c.world.view.relations, ...c.world.view.measures].map(f => JSON.stringify(f))),
  actors: new Set(c.actors.map(a => JSON.stringify(a))),
  lists: [c.module.rules?.length, c.module.actions.length, c.module.observations?.length, c.module.queries.length,
    c.module.objectives?.length, c.actors.flatMap(a => a.members).length] });
describe('an adventure installed by its head, then its whole', () => {
  for (const id of ['longman', 'wetdrusilla', 'haywad']) {
    it(`leaves ${id}'s world as its whole alone`, async () => {
      const { journey } = await reference, install = Provinces.install(id);
      const country = Countries.provinces.find(c => c.id === id)!;
      const request = { id: install, bundle: base.resolve(`data/adventures/${country.bundle}`),
        imports: { party: 'region.party' }, chapter: true as const, within: 'region__region' };
      const whole = journey.session.campaign.copy(), headed = journey.session.campaign.copy();
      await whole.install(request, base, false, false);
      const head = await AdventureHeads.files(base, country);
      const headSource = new OverlayBundleSource(base, head.files);
      await headed.install(AdventureHeads.request(country, head.bundle), headSource, false, false);
      expect(AdventureHeads.headOnly(headed.installations, install)).toBe(true);
      expect(headed.installed).not.toContain(install);
      expect(headed.module.entities.some(e => e.id === `${install}__${country.marker}`)).toBe(true);
      await headed.install(AdventureHeads.whole(request), base, false, false);
      expect(AdventureHeads.headOnly(headed.installations, install)).toBe(false);
      expect(headed.installed).toEqual(whole.installed);
      expect(headed.installations.find(m => m.id === install)).toEqual(whole.installations.find(m => m.id === install));
      whole.refreshProjection(); headed.refreshProjection();
      const a = read(whole), b = read(headed);
      for (const k of ['entities', 'facts', 'actors'] as const) {
        expect([...b[k]].filter(x => !a[k].has(x))).toEqual([]);
        expect([...a[k]].filter(x => !b[k].has(x))).toEqual([]);
      }
      expect(b.lists).toEqual(a.lists);
    }, 30000);
  }
});

// All of them in the world from its start, as a life's world is drawn (that each is there: test/aims-across-the-hex):
// nothing of one is told, offered, listed or led to because its head stands there. Read of the page and of everything
// a client may ask of it (the map's journeys, what is known, the acts), as the life begins and with the company stood
// at each of the ways in, before its adventure is come to: it is the page of the same world without them, and holds
// no head's name. They are joined to a copy of the reference country as a start joins them.
const begun = async () => {
  const without = (await reference).journey.session.campaign.copy(), given = without.copy();
  AdventureHeads.drawing = true;
  const provinces = Countries.provinces.map(c => ({ country: c.id })), files: Record<string, string> = {};
  const heads = await AdventureHeads.drawn(base, { provinces } as unknown as Region, files);
  AdventureHeads.drawing = false;
  await given.install(HeadDrafts.request(heads), new OverlayBundleSource(base, files), false);
  return [without, given].map(mapped) as [Campaign, Campaign];
};
const page = (c: Campaign): string => {
  const screen = ScreenModel.build(c);
  return JSON.stringify({ screen, known: PlayerView.observe(c), leaf: Narrator.leaf(c, screen),
    map: Itineraries.charted(c, screen), drawn: ScreenViews.drawn(c, screen) });
};
// With the map carried, which leads farther than a page without one.
const mapped = (c: Campaign): Campaign => { Earned.grant(c); c.refreshProjection(); return c; };
const stood = (c: Campaign, place: string): Campaign => {
  const at = c.world.one('at', c.playerActor!)!, call = (to: string) => ({ kind: 'call' as const, name: 'at',
    args: [c.playerActor!, to] });
  c.commitWorld(c.world.apply([{ kind: 'retract', call: call(at) }, { kind: 'assert', call: call(place) }]));
  c.refreshProjection();
  return c;
};
describe('the heads of every adventure in the world', () => {
  it('are nowhere on the page, nor at any way in', async () => {
    const [without, given] = await begun();
    expect(given.installations.filter(m => m.head).length).toBe(Countries.provinces.length);
    expect(page(given)).toBe(page(without));
    const names = new RegExp(`\\bp(${Countries.provinces.map(c => c.id).join('|')})__\\w+`);
    const seen = Countries.provinces.flatMap(c => {
      const m = names.exec(JSON.stringify(ScreenModel.build(stood(given, `region__${RegionIds.room(c.id)}`))));
      return m ? [`${c.id}: ${m[0]}`] : [];
    });
    expect(seen).toEqual([]);
  }, 60000);
  // Each head's first settlement is what those who have heard of its adventure say it is at (AdventureHearsay.said);
  // one that bears its province's name is not said twice (countries.json's eponym).
  it('names the place each is said to be at, once', () => {
    const heads = HeadsText.read(HeadDrafts.built!.read()!);
    const words = (s: string): string[] => s.toLowerCase().match(/\w{4,}/g) ?? [];
    const wrong = Countries.provinces.filter(c => {
      const { record, lists } = heads[Provinces.install(c.id)]!, seat = record.exports.seat;
      const name = lists.entities.find(e => e.id === seat)?.name ?? '';
      return !name || words(name).some(w => words(c.name).includes(w)) !== !!c.eponym;
    });
    expect(wrong.map(c => c.id)).toEqual([]);
  });
  // A head made ahead is left out of a world that has one of its kinds of thing as something else (HeadDrafts.of), so
  // no kind of theirs may have the name of one the country, its stories or another adventure declares. (An origin's,
  // which joins the world after them, is its installation's own where they have it: ModuleNamespace.renamed.)
  it('declare no kind of thing by a name of the country\'s or of another\'s', async () => {
    const heads = HeadsText.read(HeadDrafts.built!.read()!), of = new Map(Object.entries(heads).flatMap(([id, p]) =>
      Object.keys(p.catalog?.items ?? {}).map(k => [k, id] as const)));
    expect(of.size).toBeGreaterThan(0);
    const dirs = new Map(Countries.provinces.map(c => [`data/adventures/${c.bundle!.split('/')[0]}`, c.id]));
    const word = new RegExp(`\\b(${[...of.keys()].join('|')})\\b`, 'g');
    const elsewhere = Object.entries(await AssetCatalog.files(NodeBundleSource.root)).flatMap(([file, text]) => {
      const mine = RegionIds.install(dirs.get(file.split('/').slice(0, 3).join('/')) ?? '');
      const named = file.startsWith('data/origins/') ? [] : [...new Set(text.match(word))];
      return named.filter(k => of.get(k) !== mine).map(k => `${k}: ${file}`);
    });
    expect(elsewhere).toEqual([]);
  });
});

// And many heads at once (HeadDrafts, OR-9821): what a start would install, made once and kept by its texts.
describe('the heads of a world\'s adventures', () => {
  const provinces = Countries.provinces.filter(c => ['longman', 'wetdrusilla', 'ghessil'].includes(c.id));
  const region = { provinces: provinces.map(c => ({ country: c.id })) } as unknown as Region;
  // A store of the spec's own, which gives what it was given, as the disk's does.
  const store = (): ParseStorage => {
    const kept = new Map<string, Module>();
    return { copies: true, edition: 'spec', get: k => structuredClone(kept.get(k)),
      set: (k, m) => { kept.set(k, structuredClone(m)); } };
  };
  // None made ahead but where a spec makes them.
  const was = ParseCache.store, { built } = HeadDrafts;
  beforeEach(() => { delete HeadDrafts.built; });
  afterEach(() => { ParseCache.store = was; AdventureHeads.drawing = false; HeadDrafts.built = built!; });
  const drawn = async () => {
    AdventureHeads.drawing = true;
    const files: Record<string, string> = {}, requests = await AdventureHeads.drawn(base, region, files);
    return { files, requests, source: new OverlayBundleSource(base, files) };
  };
  it('installed at once are the heads installed one by one', async () => {
    const { requests, source } = await drawn(), { campaign } = (await reference).journey.session;
    const one = campaign.copy(), all = campaign.copy();
    for (const r of requests) { await one.install(r, source, false, false); }
    await all.install(HeadDrafts.request(requests), source, false, false);
    expect(all.installations).toEqual(one.installations);
    expect(requests.map(r => AdventureHeads.headOnly(all.installations, r.id))).toEqual([true, true, true]);
    one.refreshProjection(); all.refreshProjection();
    expect(read(all)).toEqual(read(one));
    expect(all.tickState.creatures.snapshot).toEqual(one.tickState.creatures.snapshot);
  }, 30000);
  // OR-10620: what a decision reads is what is near the company or what it knows of. Heads had made one take over half
  // as long again: their ways had rules read at every hour, and stood among the roads the company might take.
  it('give a decision nothing to go through: no rule or act, no road to take, and the page as it was', async () => {
    const { requests, source } = await drawn(), { campaign } = (await reference).journey.session;
    const without = campaign.copy(), given = campaign.copy();
    await given.install(HeadDrafts.request(requests), source, false, false);
    without.refreshProjection(); given.refreshProjection();
    expect(given.module.entities.length).toBeGreaterThan(without.module.entities.length);
    const acting = (c: Campaign) => [c.module.rules, c.module.actions, c.module.observations, c.module.objectives]
      .map(list => list?.length);
    expect(acting(given)).toEqual(acting(without));
    const roads = (c: Campaign) => KnownWays.graph(c, false, true);
    expect(roads(without).size).toBeGreaterThan(0);
    expect(roads(given)).toEqual(roads(without));
    expect(ScreenModel.build(given)).toEqual(ScreenModel.build(without));
    expect(PlayerView.observe(given).situations).toEqual(PlayerView.observe(without).situations);
  }, 30000);
  it('are made once: found again with nothing read or lowered, and given each world\'s seed', async () => {
    ParseCache.store = store();
    const { module, installations } = (await reference).journey.campaign;
    const of = (seed: string, at: Awaited<ReturnType<typeof drawn>>) => HeadDrafts.of(at.requests, { seed, module,
      installed: [...installations], vocabulary: Content.vocabulary() }, at.source);
    const afresh = await of('another', await drawn());
    let text: string | undefined;
    HeadDrafts.built = { read: () => text, write: made => { text = made; } };
    await of('one seed', await drawn());
    const lower = spyOn(SceneModules, 'lower'), parse = spyOn(ModuleBundle, 'load');
    try {
      const again = await drawn(), found = await of('another', again);
      expect(again.files).toEqual({});
      expect([lower.mock.calls.length, parse.mock.calls.length]).toEqual([0, 0]);
      expect(JSON.stringify(found)).toBe(JSON.stringify(afresh));
    } finally { lower.mockRestore(); parse.mockRestore(); }
  }, 30000);
});
