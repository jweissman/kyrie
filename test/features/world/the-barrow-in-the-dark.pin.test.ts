import { describe, expect, it } from 'bun:test';
import { FirstHour } from '../../support/first-hour';
import { Glanced } from '../../support/glanced';
import { Journey } from '../../../src/session/journey';
import { Sentences } from '../../../src/presentation/sentences';
import type { PlaySession } from '../../../src/session/play-session';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The barrow in the dark (the owner, 29
// November: "sensory tagging of narrative elements … disable ones that don't make sense (visual stimuli in
// darkness)"; doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28) §8). On the reference seed,
// the barrow's first level stood in
// room by room twice: once with a torch lit, once with none. With a light each room is told by what is seen; in the
// pitch dark by what is felt there (barrow.json's dark words), never by its sight. On the ledge at the foot of the
// stair under the fallen stones, the hall below is beheld only once there is a light to see it by: in the dark the
// ledge is heard, water dripping far below.
const stair = 'region__s1_ud', torch = 'light_item(region__party_1__torch)';
// The first level's rooms told in the dark by their own words (barrow.json's dark, as felt).
const rooms = (s: PlaySession) => (s.campaign.module.observations ?? [])
  .filter(o => o.id.startsWith(`${stair}_barrow_`) && o.id.endsWith('_felt')).map(o => o.place);
const told = (g: Glanced) => [...g.leaf.situation, ...g.leaf.presence,
  ...(g.leaf.exchange?.lines ?? []).map(l => l.text)].join(' ');
async function stood(lit: boolean): Promise<Map<string, { dark: boolean; told: string }>> {
  const { s } = await FirstHour.made('warrior', 'none'), g = Glanced.of(s), j = Journey.of(s, true), out = new Map();
  if (lit) { await g.perform(torch); }
  for (const room of rooms(s)) {
    j.put('party', room);
    g.look();
    out.set(room, { dark: !!g.screen.dark, told: told(g) });
  }
  return out;
}
describe('World › The barrow in the dark', () => {
  it('tells the first level by sight with a light, and by touch without one', async () => {
    const light = await stood(true), none = await stood(false);
    expect([...light.keys()].length).toBeGreaterThan(3);
    for (const [room, seen] of light) {
      const felt = none.get(room)!, scene = Sentences.split(seen.told)[0]!;
      expect([room, seen.dark, felt.dark]).toEqual([room, false, true]);
      // The room's sight, told with a light, is not told in the dark; what is told there is felt.
      expect([room, felt.told.includes(scene)]).toEqual([room, false]);
      expect([room, /under your|your hands?\b|underfoot|your fingers|the air smells|Cold air/i.test(felt.told)])
        .toEqual([room, true]);
    }
  }, 120000);
  it('beholds the hall below the ledge only by a light', async () => {
    const { s } = await FirstHour.made('warrior', 'none'), g = Glanced.of(s), j = Journey.of(s, true);
    j.put('party', stair);
    g.look();
    expect(g.screen.dark).toBe(true);
    expect(told(g)).toMatch(/water drips into water/);
    expect(told(g)).not.toMatch(/could hold the whole/);
    await g.perform(torch);
    expect(told(g)).toMatch(/could hold the whole/);
  }, 120000);
});
