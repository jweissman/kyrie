import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { WorldDrawings } from '../src/world/world-drawings';
import { PlayTool } from '../src/cli/play-tool';
import { Undertakings } from '../src/presentation/undertakings';
import { ScreenModel } from '../src/ui/screen-model';
import { Itineraries } from '../src/presentation/itinerary';
import { Narrator } from '../src/presentation/narrator';
import { EntityIndex, Spatial } from 'kyr-lang';
import { Pursuit } from '../src/session/pursuit';
import { Processes } from '../src/process';

// Every origin's premise is pursuable from the first page (the blind playtest, 13 November: BP-05). "A dead man's
// map" named Greyhold, the map drew it, and nothing routed to it. On a1, each origin's own errand: where it sends the
// company is on the map with a way planned to it (or is where the company already stands, or in its town), and
// followed, its next step is gold on the first page.
describe('the first page of each of the eight original origins', () => {
  it('can set out on its premise', async () => {
    const out: string[] = [];
    const { placements } = await WorldDrawings.of('a1', NodeBundleSource.shared);
    const stories = new Set(placements.map(p => p.scenario));
    const start = (seed: string, origin: string) => PlayTool.start(PlayTool.parse(
      ['--earned', '--world', seed, '--origin', origin, '--as', 'human/thief/Haze']));
    // The drover's errand on the reference country, which no creation offers, begins by its name (OR-2426: "Unknown
    // export s1_ud").
    expect((await start('s0', 'kin')).journey.session.campaign.world.one('at', 'party')).toBeTruthy();
    for (const origin of ['debt', 'kin', 'herbs', 'order', 'wanderer', 'map', 'lost', 'courier']) {
      // A missing father needs the drover, and a sick child needs the fever. Check the refusal
      // where the story is absent, then actually pursue that premise in a country that holds it.
      let seed = 'a1';
      if ((origin === 'kin' && !stories.has('drover')) || (origin === 'herbs' && !stories.has('fever'))) {
        await expect(start(seed, origin)).rejects.toThrow(`no ${origin} origin in ${seed}`);
        seed = origin === 'kin' ? 's0' : 'kite';
      }
      const s = (await start(seed, origin)).journey.session;
      // The origin's own errand; or, where its premise is a trouble of the country's (the fever's child, the
      // wanderer's first trouble), the first aim it is held by.
      const c = s.campaign, held = Undertakings.held(c), aim = held.find(o => Undertakings.errand(c, o)) ?? held[0];
      if (!aim) { out.push(`${origin}: no aim held on the first page`); continue; }
      const byId = EntityIndex.of(c.module.entities).byId, t = Processes.of(c, aim).target;
      const named = [...aim.toward ?? [], t.actionAt, t.subject].filter((x): x is string => !!x)
        .map(id => byId.get(id)?.space ? id : c.world.one('at', id) ?? id);
      const reach = new Set(named.flatMap(id => Spatial.ancestry(byId, id).map(e => e.id)));
      const screen = Itineraries.charted(c, ScreenModel.build(c)),
        here = new Set(Spatial.ancestry(byId, screen.place.id).map(e => e.id));
      const plans = [...screen.destinations ?? [], ...screen.roads ?? [], ...screen.around ?? [],
        ...screen.mapped ?? []];
      const routed = plans.some(p => reach.has(p.id)) || named.some(id => here.has(id))
        || [...reach].some(id => here.has(id) && byId.get(id)?.space?.kind === 'settlement');
      Pursuit.follow(c, aim.id);
      const gold = Narrator.leaf(c, ScreenModel.build(c)).glance?.acts.find(a => a.continues);
      if (!routed || !gold) {
        out.push(`${origin}: at ${screen.place.id}, toward ${named.join(',')}; routed ${routed}; gold ${gold?.label}`);
      }
    }
    expect(out).toEqual([]);
  }, 300000);
});
