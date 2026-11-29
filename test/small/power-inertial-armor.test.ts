import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Effects } from '../../src/effects';
import { Fighting } from '../../src/rules/fighting';

// A mystic's Inertial Armour (the 3.5 SRD's, psion 1: OR-2440), known to every mystic: between fights, for a power
// point, a field of the will as good as a mail coat for an hour (inertial_armored's force, never added to armour
// worn), kept beyond a fight; and without a point left, not had. Cast as a ward, by care's field_spell.
const room = 'Place p "the barrow\'s stair" is room at 0, 0.\nCompany party "You" of 1 at p.\nGoal false.';
const party = [{ name: 'Aud', raceId: 'human', classId: 'mystic', traits: ['telepath'] }];
const raise = 'field_spell(t__member_party_1,inertial_armor,t__member_party_1)';
const commands = (t: Tiny) => t.journey.choices().map(c => c.command);
const aud = (t: Tiny) => t.campaign.readout.creatures.find(c => c.id === t.campaign.readout.partyIds[0])!;
const armour = (t: Tiny) => Fighting.armorClass(Effects.combatant(CombatProjection.fighter(ItemCatalog.canon, aud(t),
  'fighters')));
describe('Inertial Armour, every mystic\'s power', () => {
  it('turns blows as a mail coat for an hour, for a power point', async () => {
    const t = await Tiny.start(room, { party, horizon: ['care'] });
    const before = armour(t), points = aud(t).state.mana;
    await t.perform(raise);
    expect(aud(t).state.mana).toBe(points - 1);
    // In cloth (no armour worn), a field of four: four harder to hit.
    expect(armour(t)).toBe(before - 4);
    await t.play('Wait an hour', 'Wait a while');
    expect(armour(t)).toBe(before);
  });
  it('is not had with no point left to pay with', async () => {
    const t = await Tiny.start(room, { party, horizon: ['care'] });
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([t.campaign.readout.partyIds[0]!]);
    lease.commit(lease.creatures.map(c => ({ ...c, state: { ...c.state, mana: 0 } }))); lease.release();
    await t.play('Wait a while');
    expect(commands(t)).not.toContain(raise);
  });
});
