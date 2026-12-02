import { describe, expect, it } from 'bun:test';
import { Earned, ModuleWriter } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Undertakings } from '../src/presentation/undertakings';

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
describe('an aim across the hex', () => {
  it('is said while no map is carried, never gold on a row no one draws, and led by the map once one is', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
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
});
