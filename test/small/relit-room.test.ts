import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A room seen again by a light lit where one had gone out is recalled, not told again whole (OR-8570): Wenna's
// torch lit in the bone hall (the mage's first hour) told the hall, its casket and riddle, the spent switch, the
// scratched stone and the frieze again, every word told before, under the fight the light fell into: twelve lines on
// one screen. Its first sentence recalls it, what the light shows that was not told before is told, and a look tells
// the room whole.
const hall = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place hall "the long hall" is room at 1, 0 indoors.
  Passage door "the hall door" is door between yard and hall.
  Initially Assert unlit(hall).
  Company party "You" of 1 at yard.
  Entity scratched: fact "a mark is scratched into the wall".
  Observe hall_scene at hall when true "A long hall of niches, each with its dead laid on their side. The floor is swept clean.".
  Observe frieze at hall when true "A frieze is painted along the wall: the dead carried to their barrow.".
  Observe mark at hall when established(scratched) "A mark is scratched into one of the small stones.".
  Goal false.`;
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text);
describe('a room seen again by a light lit again', () => {
  it('is recalled by its first sentence, what is new told whole, and the room whole on a look', async () => {
    const t = await Tiny.start(hall, { horizon: ['belongings'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
    await t.perform('go(t__door,t__hall)');
    await t.perform('light_item(t__party_1__torch)');
    expect(told(t)).toEqual(['You light a torch.', 'A long hall of niches, each with its dead laid on their side. The '
      + 'floor is swept clean.', 'A frieze is painted along the wall: the dead carried to their barrow.']);
    await t.perform('douse_light(t__member_party_1)');
    expect(t.screen.dark).toBe(true);
    // Cut while the light was out: new to the company when it is seen.
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('established', 't__scratched') }]));
    await t.perform('light_item(t__party_1__candle)');
    expect(told(t)).toEqual(['You light a candle.', 'A long hall of niches, each with its dead laid on their side.',
      'A mark is scratched into one of the small stones.']);
    expect(t.look().leaf.situation.join(' ')).toContain('A frieze is painted along the wall');
  });
});
