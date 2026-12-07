import { afterAll, afterEach, beforeAll, describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { EngineTakeUp } from '../web/engine/engine-take-up';
import { Frontier } from '../src/world/frontier';
import { Digest } from '../src/session/digest';
import type { PlaySession } from '../src/session/play-session';

// A crossing's modules joined as one batch, the road in last (OR-5060): everyone's creature facts projected, the
// world's rules settled and the whole checked once, with the road, not as each of the country's modules comes. Under
// the oracle (Frontier.oneByOne) each is projected and settled as it comes, as before; the world after either is the
// same, fact for fact and in the same order. Kite's warrior from the green to the southern march-stone, and to the
// gate of Calamy, a province of the first country. Its fragment is test/small/install-batched.
const session = (h: EngineHost) => (h as unknown as { session: PlaySession }).session;
async function crossed(to: string, oneByOne: boolean) {
  Frontier.oneByOne = oneByOne;
  const h = new EngineHost(() => undefined);
  await h.handle({ kind: 'begin', campaign: 'world', seed: 'kite', origin: 'wanderer',
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  await h.handle({ kind: 'earn' }); await h.handle({ kind: 'idle' });
  const went = await h.handle({ kind: 'travel', destination: to }) as { travel: { arrived: boolean } };
  expect(went.travel.arrived).toBe(true);
  return session(h).campaign;
}
describe('a crossing joined as one batch', () => {
  afterEach(() => { Frontier.oneByOne = false; });
  // What the world holds back is taken up while the player reads (EngineTakeUp): put off here, so that both lives grow
  // by their commands alone. A spec worker keeps no game (OR-7963), so the reading began at once and grew one life.
  const grace = EngineTakeUp.grace;
  beforeAll(() => { EngineTakeUp.grace = 1e9; });
  afterAll(() => { EngineTakeUp.grace = grace; });
  for (const to of ['region__edge_south', 'region__gate_calamy']) {
    it(`comes to the world joined one by one comes to (${to})`, async () => {
      const one = await crossed(to, true), batch = await crossed(to, false);
      expect(batch.installed).toEqual(one.installed);
      expect(batch.world.describe()).toEqual(one.world.describe());
      expect(Digest.of(batch)).toBe(Digest.of(one));
    }, 180000);
  }
});
