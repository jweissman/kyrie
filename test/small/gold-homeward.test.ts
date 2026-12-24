import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Out in the country with no aim followed, and every way on from here taken, the way toward a town leads (OR-11106):
// kite's cleric, the drover's oxen avenged, had gone to and fro on a fell till the page led nowhere.
const country = `
  Place town "Brookfast" is settlement at 0, 0.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place wild "the fells" is wilderness at 1, 0.
  Place lane "the lane" is room within wild at 0, 0 outdoors.
  Place fell "the fell" is room within wild at 1, 0 outdoors.
  Place hut "the summer hut" is room within wild at 2, 0 outdoors.
  Place den "the den" is room within wild at 1, 1 outdoors.
  Passage out "the town road" is road between green and lane.
  Passage up "the fell path" is path between lane and fell.
  Passage on "the hut path" is path between fell and hut.
  Passage side "the den path" is path between fell and den.
  Company party "You" of 1 at green.
  Goal false.`;
const lead = (t: Tiny) => t.glance.acts.map(a => a.exit);
describe('with no aim, out in the country', () => {
  it('leads on to what has not been seen, and then toward the town', async () => {
    const t = await Tiny.start(country, { horizon: [] });
    for (const go of ['out,t__lane', 'up,t__fell']) { await t.perform(`go(t__${go})`); }
    expect(lead(t).toSorted()).toEqual(['exit:t__den', 'exit:t__hut']);
    for (const go of ['on,t__hut', 'on,t__fell', 'side,t__den', 'side,t__fell']) { await t.perform(`go(t__${go})`); }
    expect(lead(t)).toEqual(['exit:t__lane']);
    await t.perform('go(t__up,t__lane)');
    expect(lead(t)).toEqual(['exit:t__green']);
  });
});
