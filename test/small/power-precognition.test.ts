import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Effects } from '../../src/effects';
import { Fighting } from '../../src/rules/fighting';

// A mystic's Defensive Precognition (the 3.5 SRD's, the seer's power known here: OR-2440): between fights, for a power
// point, the seer (or a companion) sees each blow a moment before it falls for an hour (forewarned, kept beyond a
// fight): one harder to hit, a point better at every save, as the fight reads them; gone when the hour is. Cast as any
// ward is, by care's field_spell, on the kernel and care alone.
const room = 'Place p "the barrow\'s stair" is room at 0, 0.\nCompany party "You" of 1 at p.\nGoal false.';
const as = (way: string) => [{ name: 'Aud', raceId: 'human', classId: 'mystic', traits: [way] }];
const foresee = 'field_spell(t__member_party_1,defensive_precognition,t__member_party_1)';
const commands = (t: Tiny) => t.journey.choices().map(c => c.command);
const aud = (t: Tiny) => t.campaign.readout.creatures.find(c => c.id === t.campaign.readout.partyIds[0])!;
const reckoned = (t: Tiny) => {
  const f = CombatProjection.fighter(ItemCatalog.canon, aud(t), 'fighters');
  return { armour: Fighting.armorClass(Effects.combatant(f)), save: Effects.saveModifier(f, 'will') };
};
describe('Defensive Precognition, a seer\'s power', () => {
  it('forewarns for an hour, for a power point: one harder to hit and a point better at every save', async () => {
    const t = await Tiny.start(room, { party: as('seer'), horizon: ['care'] });
    const before = reckoned(t), points = aud(t).state.mana;
    expect(commands(t)).toContain(foresee);
    await t.perform(foresee);
    expect(aud(t).state.mana).toBe(points - 1);
    expect(aud(t).state.conditions.map(s => s.id)).toContain('forewarned');
    expect(reckoned(t)).toEqual({ armour: before.armour - 1, save: before.save + 1 });
    // Not again while it holds; and gone after the hour.
    expect(commands(t)).not.toContain(foresee);
    await t.play('Wait an hour', 'Wait a while');
    expect(aud(t).state.conditions.map(s => s.id)).not.toContain('forewarned');
    expect(reckoned(t)).toEqual(before);
  });
  it('is not a telepath\'s', async () => {
    const t = await Tiny.start(room, { party: as('telepath'), horizon: ['care'] });
    expect(commands(t)).not.toContain(foresee);
  });
});
