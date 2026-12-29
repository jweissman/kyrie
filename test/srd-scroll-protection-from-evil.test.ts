import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/battle';
import { Canon } from '../src/canon/canon';
import type { LocalCatalog } from '../src/rules/module-kinds';
import { Content } from '../src/content';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';
import { LootTables } from '../src/canon/loot-tables';

const prepare = (definition: string) => {
  const content = new Content('protection-scroll');
  const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior', level: 7 });
  hero.state.inventory = [{ id: 'scroll', definition }];
  const ally = content.createCreature(ItemCatalog.canon, 'ally', { raceId: 'human', classId: 'warrior' });
  const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief' });
  const store = new CreatureStore(ItemCatalog.canon, [hero, ally, foe]);
  const battle = Battle.encounter(store, [
    { creatureId: 'hero', team: 'fighters' },
    { creatureId: 'ally', team: 'fighters' },
    { creatureId: 'foe', team: 'goblins' }
  ], { seed: 'protection-scroll' });
  while (!battle.state.outcome && battle.state.actor !== 'hero') { battle.step(battle.chosen()); }
  return { battle, store };
};

describe('the SRD scroll of Protection from Evil', () => {
  it('keeps distinct caster levels for the same kind in separate catalog uses', () => {
    const use = 'Cast protection_from_evil on ally.';
    const make = (casterLevel: number) => {
      const kinds: LocalCatalog = { items: { scroll: {
        name: 'scroll', description: 'A scroll.', category: 'consumable', use, casterLevel, source: { kyr: true },
      } } };
      return ItemCatalog.of(kinds);
    };
    const first = make(1), second = make(5);
    for (const [catalog, level] of [[first, 1], [second, 5], [first, 1]] as const) {
      expect(catalog.use('scroll')?.effects[0]).toMatchObject({ kind: 'cast', castingLevel: level });
    }
    expect(() => ItemCatalog.using('invalid', { name: 'invalid', use: 'Heal 1 health to ally.', casterLevel: 1 }))
      .toThrow('sets a caster level but does not cast a spell');
  });
  it('is a first-level scroll in minor treasure and wards an ally when read in a fight', () => {
    expect(Canon.items.scroll_of_protection_from_evil).toMatchObject({
      value: 25, use: 'Cast protection_from_evil on ally.', casterLevel: 1,
      source: { srd35: 'item:scroll-of-protection-from-evil', fidelity: 'adapted' }
    });
    expect(Canon.abilities.protection_from_evil?.spell?.level).toBe(1);
    expect(ItemCatalog.canon.use('scroll_of_protection_from_evil')?.effects).toEqual([
      expect.objectContaining({ kind: 'cast', ability: 'protection_from_evil', target: 'ally', castingLevel: 1 })
    ]);
    expect(LootTables.tiers.minor).toContain('scroll_of_protection_from_evil');

    const { battle, store } = prepare('scroll_of_protection_from_evil');
    expect(battle.legalCommands()).toContainEqual({
      actor: 'hero', ability: 'item-scroll_of_protection_from_evil', target: 'ally'
    });
    battle.step({ actor: 'hero', ability: 'item-scroll_of_protection_from_evil', target: 'ally' });
    expect(battle.state.combatants.find(f => f.id === 'ally')?.statuses)
      .toContainEqual(expect.objectContaining({ id: 'warded_from_evil', remaining: 10 }));
    expect(store.get('hero').state.inventory).toEqual([]);
  });
  it('reads six protective scrolls at their own level and spends each once', () => {
    for (const [name, id, remaining] of [
      ['darkvision', 'dark_sighted', 18], ['water_breathing', 'underwater_breath', 30],
      ['death_ward', 'death_ward', 70], ['freedom_of_movement', 'free_movement', 7],
      ['protection_from_energy', 'protected_from_fire', 500], ['resist_energy', 'fire_resistant', 300]
    ] as const) {
      const definition = 'scroll_of_' + name;
      expect(Object.values(LootTables.tiers).flat()).toContain(definition);
      const { battle, store } = prepare(definition);
      battle.step({ actor: 'hero', ability: 'item-' + definition, target: 'ally' });
      const held = battle.state.combatants.find(f => f.id === 'ally')!.statuses.find(s => s.id === id);
      expect(held, name).toMatchObject({ remaining });
      if (name === 'water_breathing') {
        expect(battle.state.combatants.find(f => f.id === 'hero')!.statuses)
          .toContainEqual(expect.objectContaining({ id, remaining: 30 }));
      }
      if (name === 'protection_from_energy') { expect(held?.absorbs).toEqual({ fire: 60 }); }
      expect(store.get('hero').state.inventory).toEqual([]);
    }
  });
});
