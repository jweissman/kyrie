import { describe, expect, it } from 'bun:test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { ModuleParser } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { PendingPlacements, type LazyUnit } from '../../src/campaign/pending-placements';
import type { KitManifest } from '../../src/world/compose/kit';
import { PlaySession } from '../../src/session/play-session';
import { Played } from '../support/played';

// What is not made yet is never taken for what is not there (OR-11295, DR-414). An inn charges more while its road is
// tolled, and whoever keeps the toll is held back until neared: what a placement has settled that others ask after
// (LazyUnit.settles) stands in the world from its start. For the one relation: whether it holds, whether none does and
// how many do each answer as the world installed whole answers, before the toll-keeper is made, as they are and after.
const root = 'test/fixtures/lazy-placements', home = readFileSync(`${root}/home/home.kyr`, 'utf8');
const inn = `
  Measure meal(place). Measure takers(place). Relation openRoad(place).
  Initially Set meal(taproom) to 2. Initially Set takers(road) to 0.
  Rule dear when tolls(?who, road) and meal(taproom) == 2 { Set meal(taproom) to 3. }
  Rule counted when count(tolls(?who, road)) > takers(road) { Increase takers(road) by 1. }
  Rule open when not tolls(?who, road) and not openRoad(road) { Assert openRoad(road). }
}`;
const toll = `Module toll "The toll on the long road" {
  Entity party: group "Your company".
  Place post "The road" is room.
  Place green "The green" is room.
  Person keeper "the toll-keeper" at green { Role "who tolls the road". Peaceable. Pronouns she. }
  Initially Assert tolls(keeper, post).
}`;
class Tolled {
  static async start(how: { lazy: boolean; settles?: boolean }): Promise<PlaySession> {
    const manifest = JSON.parse(readFileSync(`${root}/world.campaign.json`, 'utf8')) as
      { modules: { id: string; bundle: string }[]; lazy: LazyUnit[] };
    const settles: LazyUnit['settles'] = [ModuleParser.predicate('tolls(toll__keeper, home__road)')]
      .flatMap(p => p.kind === 'call' ? [p] : []);
    const files = { 'home/home.kyr': home.replace(/\n\}\s*$/, inn), 'toll/toll.kyr': toll,
      'toll/module.json': JSON.stringify({ version: 1, source: 'toll.kyr', rules: ['world'], globals: ['party'],
        imports: ['party', 'green', 'post'], roles: { party: { type: 'group' }, green: { type: 'place' }, post: { type: 'place' } } }),
      'world.campaign.json': JSON.stringify({ ...manifest, modules: [manifest.modules[0], { id: 'toll', bundle: 'toll/module.json',
        imports: { party: 'home.party', green: 'home.far_green', post: 'home.road' } }],
      lazy: [{ id: 'toll', modules: ['toll'], ...how.settles === false ? {} : { settles } }] }) };
    const source = new OverlayBundleSource(NodeBundleSource.shared,
      Object.fromEntries(Object.entries(files).map(([f, text]) => [`${root}/${f}`, text])));
    const s = await PlaySession.start(source.resolve(`${root}/world.campaign.json`), 'tolled', source,
      how.lazy ? { lazy: true } : {});
    return s.extend({ expand: c => PendingPlacements.nearing(c, source) });
  }
  static read({ campaign: { world: w } }: PlaySession) {
    const asked = (text: string) => w.test(ModuleParser.predicate(text));
    return { tolled: asked('tolls(?who, home__road)'), none: asked('not tolls(?who, home__road)'),
      many: w.related('tolls').map(f => f.args.join(' at ')), dear: asked('home__meal(home__taproom) == 3'),
      counted: asked('home__takers(home__road) == 1'), open: asked('home__openRoad(home__road)') };
  }
}
describe('what a placement held back has settled', () => {
  const walk = ['wait_hour(party)', 'wait_hour(party)', 'go(party,home__green_road,home__green,home__road)',
    'go(party,home__road_far,home__road,home__far_green)', 'wait_hour(party)'];
  it('answers as the world installed whole does, before whoever keeps the toll is made and after', async () => {
    const whole = await Tolled.start({ lazy: false }), held = await Tolled.start({ lazy: true });
    const waiting: number[] = [];
    expect(Tolled.read(whole)).toEqual({ tolled: true, none: false, many: ['toll__keeper at home__road'], dear: true,
      counted: true, open: false });
    for (const command of ['', ...walk]) {
      if (command) { await Played.perform(whole, command); await Played.perform(held, command); }
      expect([command, Tolled.read(held)]).toEqual([command, Tolled.read(whole)]);
      waiting.push(PendingPlacements.held(held.campaign).length);
    }
    expect([waiting[0], waiting.at(-1)]).toEqual([1, 0]);
    // And it is what is settled that answers: held back without it, the road is open and the inn cheap.
    const unsaid = Tolled.read(await Tolled.start({ lazy: true, settles: false }));
    expect(unsaid).toMatchObject({ tolled: false, dear: false, open: true });
  }, 30000);
  // Every kit that may wait, until it is neared or through the first frame, and whose people toll a road, says so: an
  // act done before it is in takes who tolls a road for settled (PendingPlacements.told). What else it must say is
  // held by test/held-answers.
  it('is said by every kit that may wait and tolls a road', () => {
    const kits = readdirSync('data/kits').filter(k => existsSync(`data/kits/${k}/kit.json`)), tolling: string[] = [];
    const said: Record<string, KitManifest['settles']> = {
      'raider-hold': [{ when: { folk: 'outlaws' }, fact: 'tolls($folk.band, ?road)' }],
      'toll-road': ['tolls($keepers.keepers, ?post)'] };
    for (const k of kits) {
      const m = JSON.parse(readFileSync(`data/kits/${k}/kit.json`, 'utf8')) as KitManifest;
      const texts = readdirSync(`data/kits/${k}`, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.kyr'))
        .map(f => readFileSync(`data/kits/${k}/${f}`, 'utf8'));
      if (!m.lazy || !texts.some(t => /Initially Assert tolls\(/.test(t))) { continue; }
      tolling.push(k);
      const tolls = m.settles?.filter(f => (typeof f === 'string' ? f : f.fact).startsWith('tolls('));
      expect([k, tolls]).toEqual([k, said[k]!]);
    }
    expect(tolling.sort()).toEqual(Object.keys(said));
  });
});
// A press that needs none of what is held takes along, whole, the fewest another act beside it needs, where they are no
// more than three; more are left to be read in (PendingPlacements.alongside, OR-13897). A limit of two had left an
// inn's three to be waited for at its door, once an abbey was told of there (OR-13910).
describe('what a press that needs none takes along with it', () => {
  it('is the fewest another needs, all of them, and never a crowd', () => {
    const crowd = ['a', 'b', 'c', 'd'], inn = ['x', 'y', 'z'];
    expect(PendingPlacements.alongside([crowd, [], inn])).toEqual(inn);
    expect(PendingPlacements.alongside([inn, ['w']])).toEqual(['w']);
    expect(PendingPlacements.alongside([[], crowd])).toEqual([]);
    expect(PendingPlacements.alongside([[]])).toEqual([]);
  });
});
