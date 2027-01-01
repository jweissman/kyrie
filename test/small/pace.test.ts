import { describe, expect, it } from 'bun:test';
import { LootTables } from '../../src/canon/loot-tables';
import { ItemCatalog } from '../../src/item-catalog';
import { MechanicsText } from '../../src/presentation/mechanics-text';
import { ModifierSet } from '../../src/rules/modifiers';
import { Pace } from '../../src/rules/pace';

// How fast a creature goes on foot (OR-14301; the owner, 1 January), read in one place.
describe('the pace of a creature', () => {
  const quick = { boots_of_speed: 5, greater_boots_of_speed: 10, cloak_of_swiftness: 20 };
  it('is a hundredth more a level, flat, with what is worn added to it, and half for one who is laden', () => {
    expect([1, 2, 11].map(level => Pace.of({ level, modifiers: {} }))).toEqual([1, 1.01, 1.1]);
    const modifiers = ModifierSet.sum(['greater_boots_of_speed', 'cloak_of_swiftness']
      .map(id => ItemCatalog.canon.get(id).modifiers!));
    expect(Pace.of({ level: 11, modifiers })).toBe(1.4);
    expect(Pace.of({ level: 11, modifiers, laden: true })).toBe(0.7);
  });
  it('is quickened by three things, two of them neither sold nor found yet', () => {
    expect(Object.keys(quick).map(id => ItemCatalog.canon.get(id).modifiers?.pace)).toEqual(Object.values(quick));
    const found = new Set(Object.values(LootTables.tiers).flat());
    expect(Object.keys(quick).filter(id => found.has(id))).toEqual(['boots_of_speed']);
  });
  // A card of the main game promises nothing that nothing there does (OR-14305).
  it('is on no card of the main game', () => {
    expect(MechanicsText.modifiers({ pace: 5 })).toEqual([]);
  });
});
