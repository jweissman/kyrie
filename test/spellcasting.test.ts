import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { CreatureStore } from '../src/creature-store';
import { FieldUse } from '../src/campaign/field-use';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import { Advancement } from '../src/rules/advancement';
import { Spellcasting } from '../src/rules/spellcasting';

const spells = ['cure', 'bless', 'anoint', 'prayer', 'resist_fire', 'cure_serious'];
class Casters {
  static cleric(level: number) {
    return new Content('slots').createCreature(ItemCatalog.canon, 'dori', { raceId: 'dwarf', classId: 'cleric', traits: ['vitalist'], level,
      spells, wisdom: 14 });
  }
  static cast(store: CreatureStore, ability: string) {
    return FieldUse.perform(store, ['dori'], { ability, caster: 'dori', target: 'dori', seed: ability });
  }
}

describe('prepared spells', () => {
  it('a cleric has slots by spell level from its table, plus one for wisdom 14, each holding a prayer it knows', () => {
    const dori = Casters.cleric(3);
    expect(dori.base.maxSlots).toEqual([3, 1]);
    expect(dori.base.maxMana).toBe(0);
    // A first preparation takes each level's own prayers in turn.
    expect(dori.state.prepared).toEqual([['cure', 'bless', 'anoint'], ['prayer']]);
    expect(dori.state.ready).toEqual(dori.state.prepared);
    expect(new Content('slots').createCreature(ItemCatalog.canon, 'bran', { raceId: 'human', classId: 'warrior' }).base.maxSlots).toBeUndefined();
  });
  // Any spell known is cast from a ready slot of its level or higher, the lowest ready (the SRD's; the owner, 15
  // November, P0: a mage whose slots were prepared with its first-learned spells could not cast Magic Missile).
  it('casting spends a ready slot of the spell\'s level or higher; a cantrip spends none; with none left, none is cast', () => {
    const store = new CreatureStore(ItemCatalog.canon, [Casters.cleric(3)]);
    Casters.cast(store, 'cure_minor');
    expect(store.get('dori').state.slots).toEqual([3, 1]);
    Casters.cast(store, 'cure');
    expect(store.get('dori').state.ready).toEqual([['bless', 'anoint'], ['prayer']]);
    Casters.cast(store, 'cure');
    expect(store.get('dori').state.slots).toEqual([1, 1]);
    // Resist Fire is known and was not prepared: it is cast all the same, from the second level's slot.
    Casters.cast(store, 'resist_fire');
    expect(store.get('dori').state.slots).toEqual([1, 0]);
    Casters.cast(store, 'cure');
    expect(() => Casters.cast(store, 'cure')).toThrow('No ready slot for cure');
  });
  it('Resistance gives an ally +1 to every save for ten rounds', () => {
    const content = new Content('resistance');
    const caster = content.character('warrior', 'dori', 'fighters');
    caster.level = 3; caster.hp = 300; caster.maxHp = 300;
    caster.abilities.push('resistance');
    const ally = content.character('warrior', 'bran', 'fighters');
    ally.hp = 300; ally.maxHp = 300;
    const enemy = content.character('warrior', 'g1', 'goblins');
    const battle = new Battle({ id: 'resistance', combatants: [caster, ally, enemy], abilities: Content.abilities },
      'resistance', 200);
    for (let turn = 0; turn < 40 && battle.state.actor !== 'dori'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    const one = (id: string) => battle.state.combatants.find(f => f.id === id)!;
    const saves = ['fortitude', 'reflex', 'will'];
    const before = saves.map(kind => Effects.saveModifier(one('bran'), kind));

    battle.step({ actor: 'dori', ability: 'resistance', target: 'bran' });

    expect(one('bran').statuses.find(c => c.id === 'resistant')?.remaining).toBe(10);
    expect(saves.map(kind => Effects.saveModifier(one('bran'), kind))).toEqual(before.map(value => value + 1));
    expect(one('dori').slots).toBeUndefined();
  });
  it('Dispel Magic lifts an ongoing spell from an ally in the field', () => {
    const content = new Content('field-dispel');
    const caster = content.createCreature(ItemCatalog.canon, 'dori', { raceId: 'human', classId: 'warrior', level: 7 });
    caster.base.abilities.push('dispel_magic');
    caster.base.maxSlots = [0, 0, 1]; caster.state.slots = [0, 0, 1];
    caster.state.prepared = [[], [], ['dispel_magic']]; caster.state.ready = [[], [], ['dispel_magic']];
    const ally = content.createCreature(ItemCatalog.canon, 'bran', { raceId: 'human', classId: 'warrior' });
    ally.state.conditions.push({ id: 'srd_splendid', remaining: 60, clock: 'world-time',
      source: 'eagles_splendor', by: caster.id, dispellable: true, casterLevel: 5 });
    ally.state.conditions.push({ id: 'poisoned', remaining: 60, clock: 'world-time' });
    const store = new CreatureStore(ItemCatalog.canon, [caster, ally]);
    const slots = [...store.get(caster.id).state.slots!];

    const events = FieldUse.perform(store, [caster.id, ally.id], {
      ability: 'dispel_magic', caster: caster.id, target: ally.id, seed: 'field-dispel'
    });

    expect(store.get(ally.id).state.conditions.map(s => s.id)).toEqual(['poisoned']);
    expect(store.get(caster.id).state.slots).not.toEqual(slots);
    expect(events.some(e => e.type === 'remove' && e.detail === 'srd_splendid')).toBe(true);
  });
  it('a level-17 cleric learns and casts True Resurrection on a dead companion in the field', () => {
    const caster = Casters.cleric(17);
    caster.state.advances = { qualities: 0, spells: 1 };
    expect(Advancement.learnable(caster)).toContain('true_resurrection');
    Advancement.learn(caster, 'true_resurrection');
    const outgoing = caster.state.prepared![8]![0]!;
    expect(Spellcasting.prepare(caster.state, 8, outgoing, 'true_resurrection')).toBe(true);
    const dead = new Content('true-resurrection').createCreature(ItemCatalog.canon, 'bran', {
      raceId: 'human', classId: 'warrior'
    });
    dead.state.hp = 0;
    dead.state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' });
    const store = new CreatureStore(ItemCatalog.canon, [caster, dead]);

    const events = FieldUse.perform(store, ['dori', 'bran'], {
      ability: 'true_resurrection', caster: 'dori', target: 'bran', seed: 'true-resurrection'
    });

    expect(events.some(e => e.type === 'revive' && e.target === 'bran')).toBe(true);
    expect(store.get('bran').state.hp).toBe(store.get('bran').base.maxHp);
    expect(store.get('bran').state.conditions.some(c => c.id === 'slain')).toBe(false);
    expect(store.get('dori').state.slots![8]).toBe(0);
  });
  it('preparing a spell in a ready slot readies it at once; in a spent slot, after the next rest', () => {
    const dori = Casters.cleric(3);
    expect(Spellcasting.prepare(dori.state, 0, 'bless', 'cure')).toBe(true);
    expect(dori.state.ready![0]).toEqual(['cure', 'cure', 'anoint']);
    Spellcasting.spend(dori.state, { id: 'anoint', spell: { level: 1 } });
    expect(Spellcasting.prepare(dori.state, 0, 'anoint', 'bless')).toBe(false);
    expect(dori.state.ready![0]).toEqual(['cure', 'cure']);
    expect(dori.state.prepared![0]).toEqual(['cure', 'cure', 'bless']);
    expect(Spellcasting.restore(dori.state, 9999)).toBe(1);
    expect(dori.state.ready![0]).toEqual(['cure', 'cure', 'bless']);
    expect(() => Spellcasting.prepare(dori.state, 0, 'cure', 'prayer')).toThrow();
  });
  it('rest returns slots: all of them under a roof, one in the open, lowest level first', () => {
    const dori = Casters.cleric(3);
    for (const id of ['cure', 'bless', 'prayer']) { Spellcasting.spend(dori.state, { id, spell: { level: Spellcasting.levelOf(id) } }); }
    expect(dori.state.slots).toEqual([1, 0]);
    expect(Spellcasting.restore(dori.state, 1)).toBe(1);
    expect(dori.state.slots).toEqual([2, 0]);
    expect(Spellcasting.restore(dori.state, 9999)).toBe(2);
    expect(dori.state.ready).toEqual(dori.state.prepared);
  });
  it('a creature saved before preparation existed prepares when it is loaded', () => {
    const old = Casters.cleric(3);
    delete old.base.maxSlots; delete old.state.slots; delete old.state.prepared; delete old.state.ready;
    expect(new CreatureStore(ItemCatalog.canon, [old]).get('dori').state.prepared).toEqual([['cure', 'bless', 'anoint'], ['prayer']]);
  });
});

describe('SRD school and domain spells', () => {
  it('Daze only targets humanoids of four Hit Dice or fewer and can remove their next action', () => {
    const content = new Content('daze');
    const caster = content.character('mage', 'merlin', 'fighters');
    caster.intelligence = 20; caster.hp = 300; caster.maxHp = 300;
    caster.abilities.push('daze');
    const eligible = content.character('warrior', 'eligible', 'goblins');
    eligible.level = 4; eligible.wisdom = 1; eligible.hp = 300; eligible.maxHp = 300;
    const veteran = content.character('warrior', 'veteran', 'goblins');
    veteran.level = 5; veteran.hp = 300; veteran.maxHp = 300;
    const rat = content.creature('rat', 'rat', 'goblins', 1);
    const slots = [...caster.slots ?? []];
    const battle = new Battle({ id: 'daze', combatants: [caster, eligible, veteran, rat], abilities: Content.abilities },
      'daze-2', 200);
    for (let turn = 0; turn < 40 && battle.state.actor !== 'merlin'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    const one = (id: string) => battle.state.combatants.find(f => f.id === id)!;
    expect(battle.legalCommands().filter(command => command.ability === 'daze').map(command => command.target))
      .toEqual(['eligible']);
    const armor = Effects.modifiers(one('eligible')).ac;

    battle.step({ actor: 'merlin', ability: 'daze', target: 'eligible' });

    expect(one('eligible').statuses.find(condition => condition.id === 'dazed')?.remaining).toBe(1);
    expect(Effects.modifiers(one('eligible')).noActions).toBe(true);
    expect(Effects.modifiers(one('eligible')).ac).toBe(armor);
    expect(one('merlin').slots).toEqual(slots);
  });
  it('Magic Circle Against Chaos wards one ally for ten minutes per caster level', () => {
    const content = new Content('magic-circle-chaos');
    const caster = content.character('cleric', 'dori', 'fighters');
    caster.level = 5; caster.hp = 300; caster.maxHp = 300;
    caster.abilities.push('magic_circle_chaos');
    caster.maxSlots = [0, 0, 1]; caster.slots = [0, 0, 1];
    caster.prepared = [[], [], ['magic_circle_chaos']]; caster.ready = [[], [], ['magic_circle_chaos']];
    const ally = content.character('warrior', 'bran', 'fighters');
    ally.hp = 300; ally.maxHp = 300;
    const enemy = content.character('warrior', 'g1', 'goblins');
    const battle = new Battle({ id: 'magic-circle-chaos', combatants: [caster, ally, enemy], abilities: Content.abilities },
      'magic-circle-chaos', 200);
    for (let turn = 0; turn < 40 && battle.state.actor !== 'dori'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    const one = (id: string) => battle.state.combatants.find(f => f.id === id)!;
    const ward = Content.abilities.find(ability => ability.id === 'magic_circle_chaos')!;
    expect(ward.spell).toEqual({ tradition: 'divine', level: 3, domain: 'law', school: 'abjuration' });
    expect(battle.legalCommands().filter(command => command.ability === 'magic_circle_chaos')
      .map(command => command.target).sort()).toEqual(['bran', 'dori']);
    const beforeAC = Fighting.armorClass(Effects.combatant(one('bran')));
    const saves = ['fortitude', 'reflex', 'will'];
    const beforeSaves = saves.map(kind => Effects.saveModifier(one('bran'), kind));

    battle.step({ actor: 'dori', ability: 'magic_circle_chaos', target: 'bran' });

    const warded = one('bran').statuses.find(condition => condition.id === 'warded_from_chaos');
    expect(warded?.remaining).toBe(500);
    expect(Fighting.armorClass(Effects.combatant(one('bran')))).toBe(beforeAC - 2);
    expect(saves.map(kind => Effects.saveModifier(one('bran'), kind))).toEqual(beforeSaves.map(value => value + 2));
    expect(Effects.modifiers(one('bran')).immune).toEqual(['charm']);
    expect(one('dori').slots).toEqual([0, 0, 0]);
  });
  it('Haste grants its represented SRD bonuses for one round per level', () => {
    const content = new Content('srd-haste');
    const caster = content.character('mage', 'merlin', 'fighters');
    caster.level = 5; caster.hp = 300; caster.maxHp = 300;
    caster.abilities.push('haste');
    caster.maxSlots = [0, 0, 1]; caster.slots = [0, 0, 1];
    caster.prepared = [[], [], ['haste']]; caster.ready = [[], [], ['haste']];
    const ally = content.character('warrior', 'bran', 'fighters');
    ally.hp = 300; ally.maxHp = 300;
    const enemy = content.character('warrior', 'g1', 'goblins');
    const battle = new Battle({ id: 'srd-haste', combatants: [caster, ally, enemy], abilities: Content.abilities },
      'srd-haste', 200);
    for (let turn = 0; turn < 40 && battle.state.actor !== 'merlin'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    const one = (id: string) => battle.state.combatants.find(f => f.id === id)!;
    const spell = Content.abilities.find(ability => ability.id === 'haste')!;
    expect(spell.spell).toEqual({ tradition: 'arcane', level: 3, school: 'transmutation' });
    expect(battle.legalCommands().filter(command => command.ability === 'haste')
      .map(command => command.target).sort()).toEqual(['bran', 'merlin']);
    const before = Effects.modifiers(one('bran'));

    battle.step({ actor: 'merlin', ability: 'haste', target: 'bran' });

    expect(one('bran').statuses.find(condition => condition.id === 'srd_hastened')?.remaining).toBe(5);
    const modifiers = Effects.modifiers(one('bran'));
    expect([modifiers.toHit! - (before.toHit ?? 0), modifiers.ac! - (before.ac ?? 0),
      (modifiers.saves?.reflex ?? 0) - (before.saves?.reflex ?? 0), modifiers.extraAttacksPerTurn])
      .toEqual([1, -1, 1, before.extraAttacksPerTurn]);
    expect(one('merlin').slots).toEqual([0, 0, 0]);
  });
});
