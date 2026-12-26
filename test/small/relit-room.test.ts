import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';

// A room seen again by a light lit where one had gone out is recalled, not told again whole (OR-8570): Wenna's
// torch lit in the bone hall (the mage's first hour) told the hall, its casket and riddle, the spent switch, the
// scratched stone and the frieze again, every word told before, under the fight the light fell into: twelve lines on
// one screen. Its first sentence recalls it, what the light shows that was not told before is told, and a look tells
// the room whole.
const hall = `
  Place yard "the yard" is room outdoors.
  Place hall "the long hall" is room indoors.
  Passage door "the hall door" is door between yard and hall.
  Initially Assert unlit(hall).
  Company party "You" of 1 at yard.
  Entity scratched: fact "a mark is scratched into the wall".
  Observe hall_scene at hall when true "A long hall of niches, each with its dead laid on their side. The floor is swept clean.".
  Observe frieze at hall when true "A frieze is painted along the wall: the dead carried to their barrow.".
  Observe mark at hall when established(scratched) "A mark is scratched into one of the small stones.".
  Goal false.`;
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text);
// And a room first seen by a light lit in it is told as one come to is: the place, what is to be learnt there and what
// harms, in three sentences, and what else lies there is left to its rows. The ledge under the fallen stones had told
// all a candle showed, nineteen clauses, the heaviest page of four first hours.
const vault = `
  Place yard "the yard" is room outdoors.
  Place vault "the vault" is room indoors.
  Passage door "the vault door" is door between yard and vault.
  Initially Assert unlit(vault).
  Company party "You" of 1 at yard.
  Entity sign_seen: fact "the roots over the vault are dead".
  Item door_bell "a small green bell" is bell at vault.
  Observe vault_scene at vault when true "The steps come out over a hall. Its pillars go down past your light. Far down, water lies still.".
  Observe vault_door at vault as feature when true "A stone door stands at the far end. Its makers cut their name in it.".
  Observe roots at vault as sign when true "The roots over the door are dead and grey." teaches sign_seen.
  Observe bell_hangs near door_bell when true "A small green bell hangs from a new nail.".
  Goal false.`;
describe('a room first seen by a light lit in it', () => {
  it('is told as one come to is, and whole on a look', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
    await t.perform('go(t__door,t__vault)');
    await t.perform('light_item(t__party_1__torch)');
    expect(told(t)).toEqual(['You light a torch.', 'The steps come out over a hall. Its pillars go down past your light.',
      'The roots over the door are dead and grey.']);
    // What else lies there is left to its rows and to a look, once the three are told.
    expect(Object.keys(t.glance.grounds ?? {})).toContain('t__door_bell#look');
    const { situation, presence } = t.look().leaf, whole = [...situation, ...presence].join(' ');
    for (const held of ['Far down, water lies still.', 'Its makers cut their name in it.', 'A small green bell']) {
      expect(whole).toContain(held);
    }
  });
});
// And what warns of a band is told, whatever else waits for a look: a candle lit in the old quarry's adit had shown the
// company the gallery and the stones over it, and not the husks hung in the web ahead (test/placements-a1).
const slay = (t: Tiny, id: string) => {
  const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire([id]);
  try { lease.creatures[0]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
};
describe('a room lit where a band has left its signs', () => {
  it('tells what warns of them while they live, and nothing of it once they are dead', async () => {
    const spun = vault.replace('  Goal false.', `  Place loft "the loft" is room indoors.
      Person spiders "the spiders" at loft { Role "a brood". Level 6. Species troll. }
      Observe husks at vault when able(spiders) "Husks hang in the web ahead. Something here takes prey that big.".
      Goal false.`);
    const lit = async (dead: boolean) => {
      const t = await Tiny.start(spun, { horizon: ['belongings', 'conflict'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
      if (dead) { t.campaign.readout.inhabitants['t__spiders']!.forEach(id => slay(t, id)); t.look(); }
      await t.perform('go(t__door,t__vault)');
      await t.perform('light_item(t__party_1__torch)');
      return told(t).join(' ');
    };
    expect(await lit(false)).toContain('Husks hang in the web ahead. Something here takes prey that big.');
    expect(await lit(true)).not.toContain('Husks');
  });
});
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
