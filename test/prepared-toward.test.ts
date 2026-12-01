import { describe, expect, it, spyOn } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { WorldAssembler } from '../src/world/world-assembler';
import { Digest } from '../src/session/digest';
import type { PlaySession } from '../src/session/play-session';

// The country beyond a march-stone a journey is bound for, prepared while the player reads (Frontier.prepare's
// toward, OR-5060): the map asked the way to kite's southern march-stone from the green, three hexes off, its country
// is drawn and parsed then, not as the journey (one command, no frame between its legs) comes to it. The journey then
// draws nothing, and comes to the same world as one set out on without asking the way first.
const host = () => new EngineHost(() => undefined);
const session = (h: EngineHost) => (h as unknown as { session: PlaySession }).session;
const preparing = (h: EngineHost) => (h as unknown as { preparing?: Promise<void> }).preparing;
async function begun() {
  const h = host();
  await h.handle({ kind: 'begin', campaign: 'world', seed: 'kite', origin: 'wanderer',
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  await h.handle({ kind: 'earn' }); await h.handle({ kind: 'idle' }); await preparing(h);
  return h;
}
const to = 'region__edge_south';
describe('the country beyond where a journey is bound', () => {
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
});
