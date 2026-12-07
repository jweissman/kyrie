import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { EngineTakeUp } from '../web/engine/engine-take-up';
import { WorldAssembler } from '../src/world/world-assembler';
import { Digest } from '../src/session/digest';
import type { PlaySession } from '../src/session/play-session';
import { Costs } from '../src/costs';

// The country beyond a march-stone a journey is bound for, prepared while the player reads (Frontier.prepare's
// toward, OR-5060): the map asked the way to kite's southern march-stone from the green, three hexes off, its country
// is drawn and parsed then, not as the journey (one command, no frame between its legs) comes to it. The journey then
// draws nothing, and comes to the same world as one set out on without asking the way first. And a province's way in
// likewise: the map asked the way to the gate of Calamy, its adventure is parsed then, and the journey parses none of
// it.
const host = () => new EngineHost(() => undefined);
const session = (h: EngineHost) => (h as unknown as { session: PlaySession }).session;
const preparing = (h: EngineHost) => (h as unknown as { up: { preparing?: Promise<void> } }).up.preparing;
async function begun() {
  const h = host();
  await h.handle({ kind: 'begin', campaign: 'world', seed: 'kite', origin: 'wanderer',
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  await h.handle({ kind: 'earn' }); await h.handle({ kind: 'idle' }); await preparing(h);
  return h;
}
const to = 'region__edge_south';
describe('the country beyond where a journey is bound', () => {
  // What the world holds back is taken up while the player reads (EngineTakeUp): put off here, so that both lives grow
  // by their commands alone. A spec worker keeps no game (OR-7963), so the reading began at once and grew one life.
  const grace = EngineTakeUp.grace;
  beforeAll(() => { EngineTakeUp.grace = 1e9; });
  afterAll(() => { EngineTakeUp.grace = grace; });
  it('is drawn as the map is asked the way, and the journey draws nothing, coming to the same world', async () => {
    const asked = await begun(), drawn = spyOn(WorldAssembler, 'beyond');
    try {
      await asked.handle({ kind: 'plan', destination: to });
      await preparing(asked);
      expect(drawn.mock.calls.length).toBe(1);
      drawn.mockClear();
      const went = await asked.handle({ kind: 'travel', destination: to }) as { travel: { arrived: boolean } };
      expect(went.travel.arrived).toBe(true);
      expect(drawn.mock.calls.length).toBe(0);
    } finally { drawn.mockRestore(); }
    const unasked = await begun();
    await unasked.handle({ kind: 'travel', destination: to });
    expect(session(asked).campaign.installed).toEqual(session(unasked).campaign.installed);
    expect(Digest.of(session(asked).campaign)).toBe(Digest.of(session(unasked).campaign));
  }, 180000);
  it('is parsed, a province\'s adventure, as the map is asked the way to its gate, and the journey parses none of it',
    async () => {
      const gate = 'region__gate_calamy', asked = await begun();
      await asked.handle({ kind: 'plan', destination: gate });
      await preparing(asked);
      const mark = Costs.mark();
      const went = await asked.handle({ kind: 'travel', destination: gate }) as { travel: { arrived: boolean } };
      expect(went.travel.arrived).toBe(true);
      expect(session(asked).campaign.installed).toContain('pcalamy');
      // The road on into it alone (a few hundred bytes), not the adventure's files.
      expect(Costs.since(mark).parse?.bytes ?? 0).toBeLessThan(1024);
    }, 180000);
});
