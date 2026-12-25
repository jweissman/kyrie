import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Content } from '../src/content';
import { CreatureStore } from '../src/creature-store';
import { Items } from '../src/campaign/items';
import { CombatProjection } from '../src/combat-projection';
import { Effects, type EffectContext } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { Burden } from '../src/rules/burden';
import { Checks } from '../src/rules/checks';
import { LootTables } from '../src/canon/loot-tables';
import { KindDefenses } from '../src/kind-defenses';
import { Battle } from '../src/battle';
import { Creation } from '../src/rules/creation';
import { FieldUse } from '../src/campaign/field-use';

// The item audit's gaps in what the runtime does
// (doc/history/missions/19/items.md (archived: docs-archive-2026-12-28)): a ring of regeneration's
// mending had been summed with what its wearer wears and never run (G5); a wand used out of a fight had been used up
// whole, its fifteen charges with it, where in a fight it kept what it had left (G8); what a thing worn adds to a
// quality had counted only in a fight, so a belt of giant strength let no one carry more nor force a door (G9); and one
// ring at a time (G10).
class Kit {
  static store() {
    const c = new Content('item-gaps').createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior', level: 4 });
    c.state.hp = 3;
    return new CreatureStore(ItemCatalog.canon, [c]);
  }
}

describe('what the item audit found the runtime left undone', () => {
  it('turns ten, twenty or thirty points of the matching dragon breath only while worn', () => {
    for (const [lineage, energy] of Object.entries({ red: 'fire', white: 'cold', blue: 'lightning',
      black: 'acid', bronze: 'sonic' })) {
      const dragon = new Content('rings').creature(`dragon/${lineage}_lineage`, 'worm', 'goblins');
      const breath = Content.abilities.find(a => dragon.abilities.includes(a.id) && a.id.startsWith('breathe_'));
      const harm = breath?.effects.find(e => e.kind === 'damage');
      if (harm?.kind !== 'damage' || !harm.damageType) { throw new Error(lineage); }
      for (const [grade, amount] of [['', 10], ['major_', 20], ['greater_', 30]] as const) {
        const s = Kit.store(), definition = `ring_of_${grade}${energy}_resistance`;
        Items.take(s, 'hero', { id: 'band', definition });
        const struck = (type: string) => KindDefenses.through(
          CombatProjection.fighter(ItemCatalog.canon, s.get('hero'), 'fighters'),
          { type, amount: 38, bonus: 0 }, false).amount;
        expect(struck(harm.damageType)).toBe(38);
        Items.equip(s, 'hero', 'band');
        expect(struck(harm.damageType), definition).toBe(38 - amount);
        expect(struck(energy === 'cold' ? 'fire' : 'cold')).toBe(38);
        if (grade) {
          Items.take(s, 'hero', { id: 'second', definition: `ring_of_${energy}_resistance` });
          Items.equip(s, 'hero', 'second');
          expect(struck(harm.damageType), 'only the stronger ring counts').toBe(38 - amount);
        }
      }
    }
  });
  it('lets characters equip distinct legendary staves and higher-value elite weapons', () => {
    const kinds = ['staff_of_the_anchor', 'staff_of_cinders', 'staff_of_mercy',
      'blade_of_the_last_watch', 'hammer_of_the_fallen_star'];
    const power = ItemCatalog.canon.get('staff_of_power');
    for (const id of kinds) {
      expect(LootTables.tiers.legendary).toContain(id);
      const store = Kit.store();
      Items.take(store, 'hero', { id: 'weapon', definition: id });
      Items.equip(store, 'hero', 'weapon');
      const fighter = CombatProjection.fighter(ItemCatalog.canon, store.get('hero'), 'fighters');
      expect(fighter.equipment.weapon.id).toBe(id);
      expect(fighter.equipment.hooks.onAttackHit?.length).toBeGreaterThan(0);
      expect(ItemCatalog.canon.get(id).value).toBeGreaterThanOrEqual(power.value!);
    }
    expect(ItemCatalog.canon.get('blade_of_the_last_watch').value).toBeGreaterThan(power.value!);
    expect(ItemCatalog.canon.get('hammer_of_the_fallen_star').value).toBeGreaterThan(power.value!);
    expect(ItemCatalog.canon.get('staff_of_mercy').modifiers?.bonusHealing).toBe('1d6');
    expect(ItemCatalog.canon.get('staff_of_cinders').modifiers?.bonusSpellDamage).toBe(4);
    expect(ItemCatalog.canon.get('staff_of_the_anchor').modifiers?.ac).toBe(-3);
    expect(kinds.slice(0, 3).every(id => Creation.canEquip(ItemCatalog.canon, { classId: 'mage' }, id))).toBe(true);
    expect(Creation.canEquip(ItemCatalog.canon, { classId: 'cleric' }, 'staff_of_mercy')).toBe(true);
  });
  it('executes each new weapon hook when a real attack hits', () => {
    const kinds = ['staff_of_the_anchor', 'staff_of_cinders', 'staff_of_mercy',
      'blade_of_the_last_watch', 'hammer_of_the_fallen_star'];
    for (const id of kinds) {
      const hero = new Content('weapon-hook').createCreature(ItemCatalog.canon, 'hero',
        { raceId: 'human', classId: 'warrior', level: 4 });
      hero.base.maxHp = hero.state.hp = 300;
      const store = new CreatureStore(ItemCatalog.canon, [hero]);
      const enemy = new Content('weapon-hook').createCreature(ItemCatalog.canon, 'enemy',
        { raceId: 'human', classId: 'warrior', constitution: 1 });
      enemy.base.maxHp = enemy.state.hp = 300;
      store.insert(enemy);
      Items.take(store, 'hero', { id: 'weapon', definition: id });
      Items.equip(store, 'hero', 'weapon');
      const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
        { creatureId: 'enemy', team: 'goblins' }], { seed: `hook:${id}`, maxTurns: 100 });
      for (let turn = 0; turn < 30 && !battle.view.outcome
        && !battle.record.some(event => event.type === 'attack' && event.actor === 'hero' && event.success); turn++) {
        battle.step(battle.view.actor === 'hero'
          ? battle.legalCommands().find(command => command.ability === 'melee')! : battle.chosen());
      }
      expect(battle.record.some(event => event.type === 'attack' && event.actor === 'hero' && event.success)).toBe(true);
      if (id === 'staff_of_the_anchor' || id === 'hammer_of_the_fallen_star') {
        expect(battle.record.some(event => event.type === 'save' && event.target === 'enemy' && event.kind === 'fortitude'))
          .toBe(true);
      }
      const type = id === 'staff_of_cinders' ? 'fire' : id === 'staff_of_mercy' || id === 'blade_of_the_last_watch'
        ? 'radiant' : id === 'hammer_of_the_fallen_star' ? 'force' : undefined;
      if (type) {
        expect(battle.record.some(event => event.type === 'damage' && event.actor === 'hero'
          && event.target === 'enemy' && event.damageType === type)).toBe(true);
      }
      battle.close();
    }
  });
  it('lets the Staff of Mercy strengthen a cleric\'s actual healing', () => {
    const cleric = new Content('mercy-staff').createCreature(ItemCatalog.canon, 'cleric', {
      raceId: 'human', classId: 'cleric', level: 5, traits: ['vitalist'], wisdom: 14,
      spells: ['cure', 'bless', 'anoint', 'owls_wisdom', 'resist_fire', 'cure_serious'],
    });
    cleric.base.maxHp = 100; cleric.state.hp = 10;
    const bare = new CreatureStore(ItemCatalog.canon, [structuredClone(cleric)]);
    const equipped = new CreatureStore(ItemCatalog.canon, [structuredClone(cleric)]);
    Items.take(equipped, 'cleric', { id: 'mercy', definition: 'staff_of_mercy' });
    Items.equip(equipped, 'cleric', 'mercy');
    const cast = (store: CreatureStore) => FieldUse.perform(store, ['cleric'], {
      ability: 'cure', caster: 'cleric', target: 'cleric', seed: 'mercy-healing',
    }).find(event => event.type === 'heal');
    const plain = cast(bare), stronger = cast(equipped);
    expect(stronger?.type === 'heal' && plain?.type === 'heal' && stronger.amount - plain.amount).toBeGreaterThanOrEqual(1);
    expect(stronger?.type === 'heal' && plain?.type === 'heal' && stronger.amount - plain.amount).toBeLessThanOrEqual(6);
  });
  it('mends the wearer of a ring of regeneration at the end of each of their turns', () => {
    const store = Kit.store();
    Items.take(store, 'hero', { id: 'ring-1', definition: 'ring_of_regeneration' });
    Items.equip(store, 'hero', 'ring-1');
    const hero = CombatProjection.fighter(ItemCatalog.canon, store.get('hero'), 'fighters');
    const context = { actor: hero, fighters: [hero], turn: 0, events: [], content: new Content('regen'),
      expressions: new Expressions('regen'),
      abilities: Content.abilities.map(a => a.id), retreat: false, location: null } as unknown as EffectContext;
    for (let turn = 0; turn < 12; turn++) { Effects.turnEnd(hero, context); }
    expect(hero.hp).toBeGreaterThan(3);
    expect(context.events.some(e => e.type === 'heal' && e.target === 'hero')).toBe(true);
  });
  it('keeps a wand used out of a fight, with one charge fewer, until its last', () => {
    const store = Kit.store();
    Items.take(store, 'hero', { id: 'wand-1', definition: 'wand_of_cure_minor_wounds' });
    Items.consume(store, { owner: 'hero', target: 'hero', id: 'wand-1', seed: 'first' });
    expect(store.get('hero').state.hp).toBeGreaterThan(3);
    expect(store.get('hero').state.inventory!.find(i => i.id === 'wand-1')?.charges).toBe(14);
    // Down to its last charge, it is spent with it.
    const lease = store.acquire(['hero']);
    try {
      lease.creatures[0]!.state.inventory!.find(i => i.id === 'wand-1')!.charges = 1;
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    Items.consume(store, { owner: 'hero', target: 'hero', id: 'wand-1', seed: 'last' });
    expect(store.get('hero').state.inventory!.some(i => i.id === 'wand-1')).toBe(false);
  });
  it('counts what a thing worn adds to a quality out of a fight: what is carried, and a check', () => {
    const store = Kit.store(), bare = store.get('hero');
    const [carry, force] = [Burden.capacity(ItemCatalog.canon, bare), Checks.total(ItemCatalog.canon, bare, 'brawn')];
    Items.take(store, 'hero', { id: 'belt-1', definition: 'belt_of_giant_strength' });
    Items.equip(store, 'hero', 'belt-1');
    const belted = store.get('hero');
    expect(Burden.capacity(ItemCatalog.canon, belted)).toBe(carry + 12);
    expect(Checks.total(ItemCatalog.canon, belted, 'brawn')).toBe(force + 3);
  });
  it('wears a ring on each hand, and a third in place of the first', () => {
    const store = Kit.store();
    for (const [id, kind] of [['r1', 'ring_of_strength'], ['r2', 'ring_of_minor_protection'], ['r3', 'ring_of_regeneration']]) {
      Items.take(store, 'hero', { id: id!, definition: kind! });
      Items.equip(store, 'hero', id!);
    }
    expect(store.get('hero').state.inventory!.filter(i => i.equipped && /^r\d/.test(i.id)).map(i => i.id).sort())
      .toEqual(['r2', 'r3']);
  });
});
