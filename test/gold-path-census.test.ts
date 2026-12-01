import { beforeAll, describe, expect, it } from 'bun:test';
import { TownLeadWalk } from './support/town-lead-walk';
import type { TwoExpeditions } from './support/two-expeditions';

// The gold followed, census (OR-5903; GoldPath): the reference life on s0 down under the stones and back (kept once),
// then for every province the first town gives a lead to, its sign asked and its aim followed by its gold alone to its
// way in (TownLeadWalk). At every act taken in gold, the gold goes on: never to a turn with nothing in gold and nothing
// said of what stands (a map opened that marks nothing: the deserters' bar on the road to Thackrow), never round the
// same act a third time, never into a fight the company is wiped in. Held at zero. A walk the gold leaves short of its
// way in is stranded, each with its row; the list only shrinks. A whole drawn life and some fifty walks across the
// country (about three minutes): CI's suite and the night's, never the push lane's ten seconds.
const stranded: Record<string, string> = {
  sennow: 'OR-6001: set upon by a boar on the road north, then a frontier ("nothing here bears on your aim") with the way on known',
};
describe('the gold followed from the first town into every province', () => {
  let home: TwoExpeditions;
  const reached: string[] = [], short: string[] = [], breaches: string[] = [];
  beforeAll(async () => {
    home = await TownLeadWalk.home();
    breaches.push(...home.path.breaches.map(b => `home: ${b}`));
    for (const country of await TownLeadWalk.order()) {
      try {
        const r = await TownLeadWalk.walk(home, country);
        breaches.push(...r.w.path.breaches.map(b => `${country}: ${b}`));
        (r.at === `region__gate_${country}` ? reached : short).push(country);
      } catch { short.push(country); }
    }
  }, 900000);
  it('goes on at every act taken in gold', () => { expect(breaches).toEqual([]); });
  it('leaves no life short of its way in but those known', () => {
    expect(reached.length).toBeGreaterThan(40);
    expect(short.filter(c => !(c in stranded))).toEqual([]);
    // One mended comes off the list.
    expect(Object.keys(stranded).filter(c => !short.includes(c))).toEqual([]);
  });
});
