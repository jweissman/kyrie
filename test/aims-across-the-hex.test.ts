import { describe, expect, it } from 'bun:test';
import { Earned, EntityIndex, ModuleWriter } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Undertakings } from '../src/presentation/undertakings';
import { Guarded } from '../src/presentation/guarded';
import { Keepers } from '../src/process';
import { OpenQuestion } from '../src/presentation/open-question';
import { SiteOutsides } from '../src/presentation/site-outsides';
import { AdventureCensus } from '../scripts/adventure-census';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { AdventureHeads } from '../src/world/adventure-heads';
import { Glanced } from './support/glanced';
import { Called } from './support/called';
import { HeldActs } from '../src/presentation/held-acts';
import { Pursuit } from '../src/session/pursuit';
import { Itineraries } from '../src/presentation/itinerary';
import { RegionIds } from '../src/region-ids';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { Ratchets } from '../scripts/ratchet-ledger';

// No aim lies dead: the gold leads every live aim, or says what stands (the lead's ruling, 2 December). A way across
// the hex is the map's alone (the owner, 25 November) and the map comes with the fourth level (Earned, DR-409), so an
// aim that lies wholly across it is not held before then (BeyondEdge, OR-11254): the s0 gold-follower, told of the
// Posts' office at Broadrest by Thea's road-tale, had followed it twenty turns with nothing gold, its step a journey no
// row offered (the repetition census). Once the map is had such an aim is held, and the map leads it.
// On s0 from the start, every work's aim made known at once (a harness's reach into the world), each followed in turn.
const live = (s: Said): boolean => {
  // Every row the page has: the four, the rest, and the rest as its lenses keep it.
  const all = [...s.offer.primary, ...s.offer.rest, ...Object.values(s.offer.lenses ?? {}).flat()];
  // A journey across the hex is led by the map, opened on it (DoableJourneys: view:map:<place>).
  const rows = all.flatMap(o => [o.id, o.does ?? o.id, (o.does ?? '').replace(/^view:map:/, 'travel:')]);
  return !s.going?.act || rows.includes(s.going.act) || !!s.going.said;
};
// One s0 world for the file, begun once: what is present as it starts is read before anyone travels (a journey
// installs an adventure as it nears it).
const begun = PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
// The adventures not yet present in the reference hex as the world starts (OR-8125; the owner, 14 December: "a
// ratchet on how many adventures are _not_ fully present … loaded just to the point of 'initial hooks and key
// places/faces' so that the topological connections within the hex are immutable from the jump"), a count that only
// falls (AdventureCensus.absent; adventure-census.s0.absent).
describe('the adventures present as the world starts', () => {
  it('leaves no more absent than it did', async () => {
    const { journey } = await begun;
    const absent = AdventureCensus.absent(await AdventureCensus.hexes('s0', NodeBundleSource.shared),
      journey.session.campaign.module.entities.map(e => e.id));
    expect(absent.length).toBeLessThanOrEqual(Ratchets.group('adventure-census.s0').absent!);
  }, 60000);
});
describe('an aim across the hex', () => {
  it('is not held before the map is had, and is led by the map once it is; none held ever lies dead', async () => {
    const { journey } = await begun;
    const s = journey.session, c = s.campaign, r = new Runner(s);
    const sought = (c.module.objectives ?? []).filter(o => /_sought$/.test(o.id));
    c.commitWorld(c.world.apply(sought.map(o => ({ kind: 'assert' as const,
      call: ModuleWriter.call('knows', 'party', o.id.replace(/_sought$/, '_named')) }))));
    c.refreshProjection();
    expect(Earned.of(c.world, c.playerActor)).not.toContain('the_map');
    const held = () => Undertakings.held(c).filter(o => /_sought$/.test(o.id)).map(o => o.id);
    const followed = async () => {
      const out: { id: string; said: Said | { error: string } }[] = [];
      for (const id of held()) { out.push({ id, said: await r.ask(JSON.stringify({ follow: id })) }); }
      return out;
    };
    const before = await followed();
    expect(before.filter(f => 'error' in f.said || !live(f.said)).map(f => f.id)).toEqual([]);
    const near = held();
    expect(near.length).toBeLessThan(sought.length);
    Earned.grant(c);
    c.refreshProjection();
    expect(held().length).toBeGreaterThan(near.length);
    const after = await followed();
    expect(after.filter(f => 'error' in f.said || !live(f.said)).map(f => f.id)).toEqual([]);
    expect(after.filter(f => !('error' in f.said) && /no map of the land/.test(f.said.going?.said ?? ''))).toEqual([]);
  }, 120000);
  // Never to a danger far over a new life's strength unsaid (OR-10761; the owner's playtest of 28 December: led by the
  // map to a wyvern that killed the party at once): what is told of it is said, nothing that goes there is gold, and
  // with its keeper gone the aim leads again.
  it('is said, not led, where what keeps its end is beyond the company, and leads again once it is not', async () => {
    const { journey } = await begun, s = journey.session, c = s.campaign, r = new Runner(s);
    Earned.grant(c);
    c.refreshProjection();
    const held = Undertakings.held(c).filter(o => /_sought$/.test(o.id)).map(o => ({ id: o.id,
      end: /"name":"been","args":\["[^"]+","([^"]+)"/.exec(JSON.stringify(o.when))?.[1] })).filter(o => o.end);
    const beyond = /what keeps it is more than (the company|you) can take/;
    const kept = held.filter(o => Guarded.over(c, o.end!));
    expect(kept.length).toBeGreaterThan(0);
    for (const o of kept) {
      const said = await r.ask(JSON.stringify({ follow: o.id })) as Said;
      expect([o.id, said.going?.said]).toEqual([o.id, expect.stringMatching(beyond)]);
      // Nothing of its own: at most another aim held, to be taken up meanwhile (OR-11106, AimMeanwhile), or the way to
      // whoever is told from the first page to be looking for work (OR-11544): at the store, by the green, since the
      // inn's traveller is a warrior as Wenna is (OR-12618).
      expect([o.id, said.going?.act ?? 'follow:']).toEqual([o.id, expect.stringMatching(/^(follow:|exit:region__s1_green$)/)]);
    }
    const at = { world: c.world, byId: EntityIndex.of(c.module.entities).byId };
    const one = kept.find(o => SiteOutsides.open(at, o.end!, room => new OpenQuestion(() =>
      room === o.end || !Guarded.over(c, room))).answer())!;
    c.commitWorld(c.world.apply(Keepers.bands(c, one.end!).map(g => ({ kind: 'retract' as const,
      call: ModuleWriter.call('at', g, one.end!) }))));
    c.refreshProjection();
    expect((await r.ask(JSON.stringify({ follow: one.id })) as Said).going?.said ?? '').not.toMatch(beyond);
  }, 120000);
});
// What a first town has heard of them (OR-8125; the owner, 9 December: "it seems like there's almost none"): asked for
// news, its people tell of an adventure whose head stands in the world, as hearsay (AdventureHearsay), and a place so
// heard of is on the map as heard of, its way known from the town; gone to, the adventure is taken up whole.
// Re-homed 29 December (DR-510, OR-13406): a village's keepers have no news to give until the company has been below,
// so it goes below first (its first level come into, the rest of the walk left out), and asks at the shrine.
describe('an adventure heard of in the first town', () => {
  it('is told for the asking, stands on the map as heard of, gives no aim, and is come to by its track', async () => {
    const { journey } = await begun, s = journey.session, c = s.campaign, r = new Runner(s), town = 'region__s1';
    const act = async (id: string) => {
      const said = await r.ask(JSON.stringify({ act: id }));
      if ('error' in said) { throw new Error(said.error); }
      return said;
    };
    const asked = () => c.offered().filter(o => o.schema === 'ask' && o.bindings!.statement!.startsWith('hearsay__'));
    expect(asked()).toEqual([]);
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('been', c.playerActor!, `${town}_ud_barrow_mouth`) }]));
    // Walked in by the green, whose ways it so knows: set down in the shrine, it had known of no door out of it.
    for (const to of [`${town}_green`, `${town}_shrine`]) {
      const by = c.world.related('connects').find(j => j.args[1] === c.world.one('at', c.playerActor!) && j.args[2] === to)!;
      await act(`go(${by.args[0]},${to})`);
    }
    const known = () => new Set(c.world.related('knows', c.playerActor!).map(k => k.args[1]!));
    const was = known(), aims = Undertakings.held(c).map(o => o.id);
    await r.ask('{"look":true}'); await act('wait');
    let said = await act(`talk:${town}_priest`), page = 0;
    const ask = Called.of({ campaign: c }, `${town}_`).say('Ask {priest} for news');
    const news = () => said.offer.primary.find(o => o.label === ask);
    while (!news() && page < 4) { said = await act(`focus:page:${++page}`); }
    said = await act(news()!.id);
    const told = [...known()].filter(k => !was.has(k) && k.startsWith('hearsay__'));
    expect(told.length).toBe(1);
    expect(said.scene.lines.join(' ')).toMatch(/They say .+That is (in|at) .+ track off /);
    expect(Undertakings.held(c).map(o => o.id)).toEqual(aims);
    const way = c.world.related('leadsTo', told[0])[0]!.args[1]!, install = RegionIds.install(way.replace('region__way_', ''));
    const mark = ScreenModel.build(c).region?.land?.marks.find(m => m.id === way);
    expect(mark?.state).toBe('heard');
    // Its head alone stands there till a company does.
    expect(AdventureHeads.headOnly(c.installations, install)).toBe(true);
    await act('focus:place');
    // The page offers the way there and never leads to it: it was only heard of (CompanySenses.heardOnly).
    for (const leg of Itineraries.plan(c, way)!.legs) {
      const led = Glanced.of(s).glance.acts.filter(x => x.command?.endsWith(`,${way})`)).flatMap(x => x.whys as string[]);
      expect(led.filter(w => ['deeper', 'onward', 'leads', 'toward', 'named'].includes(w))).toEqual([]);
      await act(`go(${leg.passage},${leg.to})`);
    }
    expect(c.world.one('at', c.playerActor!)).toBe(way);
    expect(AdventureHeads.headOnly(c.installations, install)).toBe(false);
    // Come to, it is gone into (OR-8125): with no aim followed, the page leads on into it from its way in.
    Pursuit.follow(c);
    expect(Glanced.of(s).glance.acts.map(a => HeldActs.to(a)).filter(x => x?.startsWith(`${install}__`)).length)
      .toBeGreaterThan(0);
  }, 60000);
  // Never as news of where the company has been (OR-10720): stood at either way in of one nobody has told it of yet
  // (its gate on the land, here), that one is asked of nobody. (Levan's, at the store: Samwise has told his.)
  it('is told by nobody once the company has stood at a way in to it', async () => {
    const { journey } = await begun, s = journey.session, c = s.campaign, town = 'region__s1', me = c.playerActor!;
    const at = c.world.one('at', me)!, been = (to: string) => ModuleWriter.call('been', me, to);
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', me, at) },
      { kind: 'assert', call: ModuleWriter.call('at', me, `${town}_shop`) }]));
    c.refreshProjection();
    const asked = () => c.offered().filter(o => o.schema === 'ask').map(o => o.bindings!.statement!)
      .filter(f => f.startsWith('hearsay__'));
    const [first] = asked();
    expect(first).toBeDefined();
    const id = first!.replace(/^hearsay__|_told$/g, '');
    c.commitWorld(c.world.apply([{ kind: 'assert', call: been(`region__${RegionIds.room(id)}`) }]));
    await new Runner(s).ask('{"act":"wait"}');
    expect(c.world.test(ModuleWriter.call('stale', first!))).toBe(true);
    expect(asked()).not.toContain(first!);
  }, 60000);
  // Nor, warned off such an aim, to an adventure known by hearsay alone in its place (OR-10727): only its head is in
  // the world until it is come to, so nothing can say whether it is beyond the company too. At the charcoal-burners',
  // every other way taken, the one told of leads for being untaken beside an aim nothing is warned of, and beside one
  // that is, it is there to be gone to and leads for nothing.
  it('is not left for a place known by hearsay alone, whose danger nobody can say', async () => {
    const { journey } = await begun, s = journey.session, c = s.campaign, me = c.playerActor!, call = ModuleWriter.call;
    const knows = (f: string) => ({ kind: 'assert' as const, call: call('knows', me, f) });
    const from = c.world.one('at', me)!, clearing = 'region__s1_wood_burners';
    const by = new Set(c.world.related('connects').filter(w => w.args.includes(clearing)).flatMap(w => w.args.slice(1)));
    const [fact, way] = c.world.related('leadsTo').map(l => l.args)
      .find(([f, to]) => f!.startsWith('hearsay__') && by.has(to!) && !c.world.test(call('been', me, to!)))!;
    c.commitWorld(c.world.apply([{ kind: 'retract', call: call('at', me, from) },
      { kind: 'assert', call: call('at', me, clearing) }, knows(fact!), ...(c.module.objectives ?? [])
        .filter(o => /_sought$/.test(o.id)).map(o => knows(o.id.replace(/_sought$/, '_named')))]));
    Earned.grant(c);
    c.refreshProjection();
    const led = { warned: [] as boolean[], other: [] as boolean[] };
    for (const { id } of Undertakings.held(c).filter(o => /_sought$/.test(o.id))) {
      Pursuit.follow(c, id);
      const drawn = ScreenModel.build(c);
      const screen = { ...drawn, exits: drawn.exits.map(e => ({ ...e, visited: e.destination.id !== way })) };
      const glance = Narrator.leaf(c, screen).glance!;
      const far = /what keeps it is more than (the company|you) can take/.test(glance.continuance?.said ?? '');
      led[far ? 'warned' : 'other'].push(glance.acts.some(a => HeldActs.to(a) === way));
    }
    expect(led.other).toContain(true);
    expect(led.warned.length).toBeGreaterThan(0);
    expect(led.warned).not.toContain(true);
  }, 60000);
});
