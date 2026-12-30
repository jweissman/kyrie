import { ModuleWriter } from 'kyr-lang';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { Checks } from '../src/rules/checks';
import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { CombatProjection } from '../src/combat-projection';
import { PartyCapabilities } from '../src/rules/party-capabilities';
import { prepare, press } from './support/field-magic';
import { offered } from './support/mint';
import { Tiny } from './support/tiny';
import { adept, foe } from './support/spell-trial';

describe('Melded gear', () => {
  it('keeps tools and training through a change and leaves the lock to another companion', () => {
    const book = ItemCatalog.canon, mage = CombatProjection.creature(adept(['shapechange']));
    const ally = CombatProjection.creature(foe());
    mage.traits = [...mage.traits ?? [], 'safecracker'];
    mage.state.skills = ['lockwork'];
    ally.state.skills = ['lockwork'];
    mage.state.inventory = ['shovel', 'thieves_tools'].map(definition => ({ id: definition, definition }));
    const group = [mage, ally];
    const can = (skill: string) => PartyCapabilities.brings(book, skill, mage);
    expect(can('digging')).toBeTrue();
    expect(PartyCapabilities.tool(book, 'lockwork', mage)).toBe('thieves_tools');
    mage.state.conditions.push({ id: 'spider_form', remaining: 4 });
    expect(PartyCapabilities.knows('lockwork', mage)).toBeTrue();
    expect(can('lockwork')).toBeFalse();
    expect(CharacterSheets.skills(book, mage).some(s => s.id === 'lockwork')).toBeFalse();
    expect(can('digging')).toBeFalse();
    expect(can('climbing')).toBeTrue();
    expect(PartyCapabilities.tool(book, 'lockwork', mage)).toBeUndefined();
    expect(Checks.maker(book, group, 'lockwork')).toBe(ally);
    expect(PartyCapabilities.providers(book, 'lockwork', group)).toEqual([ally]);
    const bearings = PartyCapabilities.bearings(book, [mage], true);
    for (const id of ['lockwork', 'digging', 'climbing']) {
      expect(PartyCapabilities.hasBy(book, id, bearings)).toBe(can(id));
    }
    mage.state.conditions.pop();
    expect(CharacterSheets.skills(book, mage).some(s => s.id === 'lockwork')).toBeTrue();
    expect(PartyCapabilities.tool(book, 'lockwork', mage)).toBe('thieves_tools');
    expect(can('digging')).toBeTrue();
  });
  it('keeps a staff in the pack without letting a mouse put it down', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Company party "You" of 1 at yard.
      Item anchor "a black staff" is staff_of_the_anchor at yard.
      Goal false.`, { horizon: ['canon', 'probing', 'belongings'],
      party: [{ name: 'Wren', raceId: 'human', classId: 'mage', level: 17, traits: ['metamorph'] }] });
    await prepare(t, 'shapechange');
    await press(t, 'take_item(t__anchor');
    expect(offered(t, 'put_item(t__anchor')).toBeDefined();
    await press(t, 'field_spell(t__member_party_1,shapechange__mouse,t__member_party_1)');
    expect(t.world.test(ModuleWriter.call('ownedItem', 't__anchor', 't__member_party_1'))).toBeTrue();
    expect(offered(t, 'put_item(t__anchor')).toBeUndefined();
    await press(t, 'field_spell(t__member_party_1,shapechange__become_dragon,t__member_party_1)');
    await press(t, 'put_item(t__anchor');
    expect(t.world.test(ModuleWriter.call('ownedItem', 't__anchor', 't__member_party_1'))).toBeFalse();
  });
});
