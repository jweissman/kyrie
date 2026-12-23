import { describe, expect, it } from 'bun:test';
import { Earned, EntityIndex, ModuleWriter } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Undertakings } from '../src/presentation/undertakings';
import { Guarded } from '../src/presentation/guarded';
import { Keepers } from '../src/process';
import { SiteOutsides } from '../src/presentation/site-outsides';
import { AdventureCensus } from '../scripts/adventure-census';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Ratchets } from '../scripts/ratchet-ledger';

// No aim lies dead: the gold leads every live aim, or says what stands (the lead's ruling, 2 December). A way across
// the hex is the map's alone (the owner, 25 November) and the map is hidden till one is carried (Earned), so an aim
// whose step is a journey across the hex is said while no map is carried, not gold on a row no client draws: the s0
// gold-follower, told of the Posts' office at Broadrest by Thea's road-tale, had followed it twenty turns with nothing
// gold, its step a journey no row offered (the repetition census). Once a map is carried, the map leads it.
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
  it('is said while no map is carried, never gold on a row no one draws, and led by the map once one is', async () => {
    const { journey } = await begun;
    const s = journey.session, c = s.campaign, r = new Runner(s);
    const sought = (c.module.objectives ?? []).filter(o => /_sought$/.test(o.id));
    c.commitWorld(c.world.apply(sought.map(o => ({ kind: 'assert' as const,
      call: ModuleWriter.call('knows', 'party', o.id.replace(/_sought$/, '_named')) }))));
    c.refreshProjection();
    expect(Earned.of(c.world, c.playerActor)).not.toContain('the_map');
    const held = Undertakings.held(c).filter(o => /_sought$/.test(o.id)).map(o => o.id);
    const followed = async () => {
      const out: { id: string; said: Said | { error: string } }[] = [];
      for (const id of held) { out.push({ id, said: await r.ask(JSON.stringify({ follow: id })) }); }
      return out;
    };
    const before = await followed();
    expect(before.filter(f => 'error' in f.said || !live(f.said)).map(f => f.id)).toEqual([]);
    const said = before.filter(f => !('error' in f.said) && /no map of the land/.test(f.said.going?.said ?? ''));
    expect(said.length).toBeGreaterThan(0);
    Earned.grant(c);
    c.refreshProjection();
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
    const kept = held.filter(o => Guarded.over(c, o.end!)), beyond = /what keeps it is more than the company can take/;
    expect(kept.length).toBeGreaterThan(0);
    for (const o of kept) {
      const said = await r.ask(JSON.stringify({ follow: o.id })) as Said;
      expect([o.id, said.going?.said]).toEqual([o.id, expect.stringMatching(beyond)]);
      expect([o.id, said.going?.act]).toEqual([o.id, undefined]);
    }
    const at = { world: c.world, byId: EntityIndex.of(c.module.entities).byId };
    const one = kept.find(o => SiteOutsides.open(at, o.end!, room => room === o.end || !Guarded.over(c, room)))!;
    c.commitWorld(c.world.apply(Keepers.bands(c, one.end!).map(g => ({ kind: 'retract' as const,
      call: ModuleWriter.call('at', g, one.end!) }))));
    c.refreshProjection();
    expect((await r.ask(JSON.stringify({ follow: one.id })) as Said).going?.said ?? '').not.toMatch(beyond);
  }, 120000);
});
