import { describe, expect, it } from 'bun:test';
import { Engaged } from '../../src/presentation/engaged';
import type { Act, Screen } from '../../src/presentation/screen-types';
import { Tiny } from '../support/tiny';

// What is needed knows what the company can do: in the dark with a torch in the pack, "No light" beside "light the
// torch" had the player arbitrate between the two (the blind playtest, 13 November). Said as it is, and lit, not said.
const hall = `
  Place yard "the yard" is room outdoors.
  Place hall "the dark hall" is room indoors.
  Passage door "the hall door" is door between yard and hall.
  Initially Assert unlit(hall).
  Company party "You" of 1 at yard.
  Goal false.`;

describe('the dark, as what is needed', () => {
  it('is "Dark" while a light is to hand, and nothing once it is lit', async () => {
    const t = await Tiny.start(hall, { horizon: ['belongings'], unread: true });
    await t.perform('go(t__door,t__hall)');
    expect(t.glance.need ?? []).toContain('Dark, a light to hand');
    expect(t.glance.need ?? []).not.toContain('No light');
    await t.perform('light_item(t__party_1__torch)');
    expect(t.glance.need ?? []).toEqual([]);
    expect([t.costs.region, t.costs.world]).toEqual([undefined, undefined]);
  });
});
// Warned off in a dark hall, a company whose mage had Light ready was told that it had no light (OR-13664).
describe('a threat stood before in the dark', () => {
  it('is answered by a spell of light, as by a torch, and by no other spell', () => {
    const cast = (technique: string, light?: true): Act => ({ key: technique, label: technique, does: 'field_spell',
      command: `field_spell(mage,${technique},you)`, ...light ? { light } : {} });
    const screen = { warned: { id: 'boar' }, camp: [], people: [], things: [], items: [], exits: [], unplaced: [],
      party: [{ id: 'mage', acts: [cast('conjure_light', true), cast('mage_armour')] }] } as unknown as Screen;
    expect(Engaged.screen(screen).party[0]!.acts.map(a => a.label)).toEqual(['conjure_light']);
  });
});
