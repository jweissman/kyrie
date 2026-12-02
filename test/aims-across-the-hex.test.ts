import { describe, expect, it } from 'bun:test';
import { Earned, ModuleWriter } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Undertakings } from '../src/presentation/undertakings';

// No aim lies dead: the gold leads every live aim (the lead's ruling, 2 December). A way across the hex is the map's
// alone (the owner, 25 November) and the map is hidden till one is carried (Earned), so an aim whose every place lies
// in another hex is not held until a map is: the s0 gold-follower, told of the Posts' office at Broadrest by Thea's
// road-tale, had followed it twenty turns with nothing gold, its step a journey no row offered (the repetition census).
// On s0 from the start, every work's aim made known at once (a harness's reach into the world): those held each lead
// somewhere a row goes, or say what stands; those across the hex come once a map is carried, and lead then too.
const live = (s: Said): boolean => {
  // Every row the page has: the four, the rest, and the rest as its lenses keep it.
  const all = [...s.offer.primary, ...s.offer.rest, ...Object.values(s.offer.lenses ?? {}).flat()];
  // A journey across the hex is led by the map, opened on it (DoableJourneys: view:map:<place>).
  const rows = all.flatMap(o => [o.id, o.does ?? o.id, (o.does ?? '').replace(/^view:map:/, 'travel:')]);
  return !s.going?.act || rows.includes(s.going.act) || !!s.going.said;
};
describe('an aim across the hex', () => {
  it('is held, and led, only once a map is carried', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
    const s = journey.session, c = s.campaign, r = new Runner(s);
    const sought = (c.module.objectives ?? []).filter(o => /_sought$/.test(o.id));
    c.commitWorld(c.world.apply(sought.map(o => ({ kind: 'assert' as const,
      call: ModuleWriter.call('knows', 'party', o.id.replace(/_sought$/, '_named')) }))));
    c.refreshProjection();
    expect(Earned.of(c.world, c.playerActor)).not.toContain('the_map');
    const before = new Set(Undertakings.held(c).map(o => o.id)), held = sought.filter(o => before.has(o.id));
    const dead = async (ids: string[]) => {
      const out: string[] = [];
      for (const id of ids) {
        const said = await r.ask(JSON.stringify({ follow: id }));
        if ('error' in said || !live(said)) { out.push(id); }
      }
      return out;
    };
    expect(await dead(held.map(o => o.id))).toEqual([]);
    const across = sought.filter(o => c.world.test(o.when) && !before.has(o.id));
    expect(across.length).toBeGreaterThan(0);
    Earned.grant(c);
    c.refreshProjection();
    const after = new Set(Undertakings.held(c).map(o => o.id));
    expect(across.filter(o => !after.has(o.id))).toEqual([]);
    expect(await dead(across.map(o => o.id))).toEqual([]);
  }, 120000);
});
