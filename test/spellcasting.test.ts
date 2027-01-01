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
import { Creation } from '../src/rules/creation';
import { Targeting } from '../src/rules/targeting';
import { Summoning } from '../src/summoning';
import { Expressions } from '../src/rules/expressions';
import { Canon } from '../src/canon/canon';
import { CombatProjection } from '../src/combat-projection';
import type { EffectContext } from '../src/effect-context';

const spells = ['cure', 'bless', 'anoint', 'owls_wisdom', 'resist_fire', 'cure_serious'];
class Casters {
  // Of Wisdom 12, whose modifier is one bonus slot, of the first level, by the SRD (OR-1396).
  static cleric(level: number, wisdom = 12) {
    return new Content('slots').createCreature(ItemCatalog.canon, 'dori', { raceId: 'dwarf', classId: 'cleric', traits: ['vitalist'], level,
      spells, wisdom });
  }
  static cast(store: CreatureStore, ability: string) {
    return FieldUse.perform(store, ['dori'], { ability, caster: 'dori', target: 'dori', seed: ability });
  }
}

describe('Gravity Press, a Kyr evocation', () => {
  it('lets an evoker learn and cast Gravity Press as a first-level spell', () => {
    const content = new Content('gravity-press');
    const caster = content.createCreature(ItemCatalog.canon, 'mage', { raceId: 'human', classId: 'mage',
      traits: ['evoker'], spells: ['magic_missile', 'burning_hands', 'shocking_grasp', 'acid_arrow', 'scorching_ray', 'fireball'] });
    caster.state.experience = Advancement.threshold(2);
    Advancement.train(caster, 'gravity-press');
    expect(Advancement.learnable(caster)).toContain('gravity_press');
    Advancement.learn(caster, 'gravity_press');
    const fighter = CombatProjection.fighter(ItemCatalog.canon, caster, 'fighters');
    fighter.hp = fighter.maxHp = 300; fighter.intelligence = 30;
    const enemy = content.character('warrior', 'enemy', 'goblins');
    enemy.hp = enemy.maxHp = 300; enemy.constitution = 1; enemy.abilities = ['wait'];
    const battle = new Battle({ id: 'gravity-press', combatants: [fighter, enemy], abilities: Content.abilities },
      'gravity-press', 100);
    for (let turn = 0; turn < 30 && battle.state.actor !== 'mage'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    const before = battle.state.combatants.find(member => member.id === 'mage')!.slots![0]!;
    const events = battle.step({ actor: 'mage', ability: 'gravity_press', target: 'enemy' });
    const damage = events.find(event => event.type === 'damage' && event.target === 'enemy');
    expect(damage?.type === 'damage' && [damage.damageType, damage.rolled >= 1, damage.rolled <= 4])
      .toEqual(['force', true, true]);
    expect(events.some(event => event.type === 'save' && event.kind === 'fortitude' && event.target === 'enemy')).toBe(true);
    expect(battle.state.combatants.find(member => member.id === 'mage')!.slots![0]).toBe(before - 1);
  });
});

describe('prepared spells', () => {
  it('lets a cleric learn Remove Blindness/Deafness and restore an ally in the field', () => {
    const caster = Casters.cleric(5);
    caster.state.advances = { qualities: 0, spells: 1 };
    expect(Advancement.learnable(caster)).toContain('remove_blindness_deafness');
    Advancement.learn(caster, 'remove_blindness_deafness');
    const ally = new Content('remove-blindness').createCreature(ItemCatalog.canon, 'bran', {
      raceId: 'human', classId: 'warrior'
    });
    ally.state.conditions.push(...['blinded', 'deafened', 'poisoned'].map(id =>
      ({ id, remaining: 60, clock: 'world-time' as const })));
    const store = new CreatureStore(ItemCatalog.canon, [caster, ally]);
    const before = store.get('dori').state.slots![2]!;
    const events = FieldUse.perform(store, ['dori', 'bran'], {
      ability: 'remove_blindness_deafness', caster: 'dori', target: 'bran', seed: 'remove-blindness'
    });
    expect(store.get('bran').state.conditions.map(condition => condition.id)).toEqual(['poisoned']);
    expect(events.flatMap(event => event.type === 'remove' ? [event.detail] : []).sort())
      .toEqual(['blinded', 'deafened']);
    expect(store.get('dori').state.slots![2]).toBe(before - 1);
  });
  it('the inflict-wounds family keeps its SRD identities and divine levels', () => {
    const expected = [
      ['inflict_minor_wounds', 0],
      ['inflict_light_wounds', 1],
      ['inflict_moderate_wounds', 2],
      ['inflict_serious_wounds', 3],
      ['inflict_critical_wounds', 4]
    ] as const;
    for (const [id, level] of expected) {
      const ability = Content.abilities.find(a => a.id === id)!;
      expect(ability.spell?.level).toBe(level);
      expect(ability.spell?.school).toBe('necromancy');
      expect(Canon.abilities[id]!.source?.srd35).toBeTruthy();
    }
  });
  it('a cleric has slots by spell level from its table, plus its bonus slots for wisdom, each holding a prayer it knows', () => {
    const dori = Casters.cleric(3);
    expect(dori.base.maxSlots).toEqual([3, 1]);
    // The SRD's bonus spells: a modifier's worth of levels, one of each, and another of the first at a modifier of 5.
    expect([14, 16, 20].map(wisdom => Casters.cleric(3, wisdom).base.maxSlots)).toEqual([[3, 2], [3, 2], [4, 2]]);
    expect([0, 1, 4, 5].map(m => [1, 2, 3, 4].map(level => Spellcasting.bonus(m, level))))
      .toEqual([[0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 1, 1], [2, 1, 1, 1]]);
    expect(dori.base.maxMana).toBe(0);
    // A first preparation takes each level's own prayers in turn.
    expect(dori.state.prepared).toEqual([['cure', 'bless', 'anoint'], ['owls_wisdom']]);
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
    expect(store.get('dori').state.ready).toEqual([['bless', 'anoint'], ['owls_wisdom']]);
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
    expect(() => Spellcasting.prepare(dori.state, 0, 'cure', 'owls_wisdom')).toThrow();
  });
  it('rest returns slots: all of them under a roof, one in the open, lowest level first', () => {
    const dori = Casters.cleric(3);
    for (const id of ['cure', 'bless', 'owls_wisdom']) { Spellcasting.spend(dori.state, { id, spell: { level: Spellcasting.levelOf(id) } }); }
    expect(dori.state.slots).toEqual([1, 0]);
    expect(Spellcasting.restore(dori.state, 1)).toBe(1);
    expect(dori.state.slots).toEqual([2, 0]);
    expect(Spellcasting.restore(dori.state, 9999)).toBe(2);
    expect(dori.state.ready).toEqual(dori.state.prepared);
  });
  it('a creature saved before preparation existed prepares when it is loaded', () => {
    const old = Casters.cleric(3);
    delete old.base.maxSlots; delete old.state.slots; delete old.state.prepared; delete old.state.ready;
    expect(new CreatureStore(ItemCatalog.canon, [old]).get('dori').state.prepared).toEqual([['cure', 'bless', 'anoint'], ['owls_wisdom']]);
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
    expect(ward.spell).toEqual({ subschool: 'warding', willingAllies: true,
      descriptors: ['lawful'],
      tradition: 'divine', level: 3, domain: 'law', range: 'touch', school: 'abjuration' });
    expect(battle.legalCommands().filter(command => command.ability === 'magic_circle_chaos')
      .map(command => command.target).sort()).toEqual(['bran', 'dori', 'g1']);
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
    expect(spell.spell).toEqual({ willingAllies: true, resistance: true,
      subschool: 'time', tradition: 'arcane', level: 3, range: 'close', school: 'transmutation' });
    expect(battle.legalCommands().filter(command => command.ability === 'haste')
      .map(command => command.target).sort()).toEqual(['bran', 'g1', 'merlin']);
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

describe('SRD alignment and signature spells', () => {
  it('detects alignment dimensions and targets them as creature traits', () => {
    const content = new Content('srd-alignment');
    const balor = content.creature('balor', 'balor', 'goblins');
    const archon = content.creature('archon', 'archon', 'goblins');
    const human = content.character('warrior', 'human', 'fighters');
    expect(Targeting.bears(balor, 'evil')).toBe(true);
    expect(Targeting.bears(balor, 'chaotic')).toBe(true);
    expect(Targeting.bears(archon, 'good')).toBe(true);
    expect(Targeting.bears(archon, 'lawful')).toBe(true);
    expect(Targeting.bears(human, 'evil')).toBe(false);

    const listed = new Content('srd-alignment-list');
    const evil = listed.creature('balor', 'evil-target', 'goblins');
    const good = listed.creature('archon', 'good-target', 'goblins');
    expect([evil, good].filter(fighter => Targeting.bears(fighter, 'evil'))
      .map(fighter => fighter.id)).toEqual(['evil-target']);
    expect([evil, good].filter(fighter => Targeting.bears(fighter, 'good'))
      .map(fighter => fighter.id)).toEqual(['good-target']);
  });
  it('pins the four aimed Meteor Swarm impacts and their burst', () => {
    const spell = Content.abilities.find(ability => ability.id === 'meteor_swarm')!;
    expect(spell.spell).toEqual({ subschool: 'fire',
      descriptors: ['fire'], instantaneous: true,
      tradition: 'arcane', level: 9, range: 'long', school: 'evocation', resistance: true });
    expect(spell.effects.map(effect => effect.kind === 'damage' ? {
      amount: effect.amount, damageType: effect.damageType, target: effect.target,
      count: effect.count,
    } : null)).toEqual([
      expect.objectContaining({ damageType: 'bludgeoning', target: 'enemy', count: { kind: 'literal', value: 4 } }),
      expect.objectContaining({ damageType: 'fire', target: 'enemies' }),
    ]);
  });
  it('pins a grouped summon as side-owned high-level creatures', () => {
    const content = new Content('srd-gate-summon');
    const caster = content.character('mage', 'caster', 'fighters');
    caster.level = 17;
    const context: EffectContext = { actor: caster, fighters: [caster], turn: 1, events: [],
      content, abilities: [], retreat: false, location: null, expressions: new Expressions('srd-gate-summon') };
    Summoning.call({ kind: 'summon', creature: 'solar', target: 'self',
      amount: { kind: 'literal', value: 3 }, level: 17 }, caster, context);
    const summoned = context.fighters.filter(fighter => fighter.summoner === 'caster');
    expect(summoned).toHaveLength(3);
    expect(summoned.every(fighter => fighter.team === 'fighters' && fighter.level === 17)).toBe(true);
  });
});

describe('SRD high-level necromancy', () => {
  it('Horrid Wilting and Wail of the Banshee fill their eighth- and ninth-level school and domain cells', () => {
    const content = new Content('srd-high-necromancy');
    const cast = (id: string, level: number, tier: number, calling: 'mage' | 'cleric' = 'mage') => {
      const casterId = calling === 'mage' ? 'merlin' : 'dori';
      const caster = content.character(calling, casterId, 'fighters');
      caster.level = level; caster.intelligence = 16; caster.wisdom = 16; caster.hp = 500; caster.maxHp = 500;
      caster.abilities.push(id);
      const slots = Array.from({ length: tier }, (_, index) => Number(index === tier - 1));
      caster.maxSlots = slots; caster.slots = [...slots]; caster.prepared = slots.map(n => n ? [id] : []);
      caster.ready = slots.map(n => n ? [id] : []);
      const foes = ['g1', 'g2', 'g3'].map(name => {
        const foe = content.character('warrior', name, 'goblins');
        foe.hp = 900; foe.maxHp = 900;
        return foe;
      });
      const battle = new Battle({ id: 'srd-high-necromancy', combatants: [caster, ...foes],
        abilities: Content.abilities }, id, 200);
      for (let turn = 0; turn < 40 && battle.state.actor !== casterId; turn++) {
        battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
      }
      const command = battle.legalCommands().find(option => option.ability === id);
      expect(command).toBeDefined();
      const events = battle.step(command!);
      return { battle, events, casterId };
    };
    const wilting = Content.abilities.find(ability => ability.id === 'horrid_wilting')!;
    const oceanWilting = Content.abilities.find(ability => ability.id === 'horrid_wilting_ocean')!;
    const wail = Content.abilities.find(ability => ability.id === 'wail_of_the_banshee')!;
    const deathWail = Content.abilities.find(ability => ability.id === 'wail_of_the_banshee_death')!;
    expect(wilting.spell).toEqual({ subschool: 'drain', instantaneous: true,
      tradition: 'arcane', level: 8, range: 'long', school: 'necromancy', resistance: true });
    expect(oceanWilting.spell).toEqual({ subschool: 'drain', instantaneous: true,
      tradition: 'divine', level: 8, range: 'long', school: 'necromancy',
      domain: 'ocean', domainOnly: true, resistance: true });
    expect(wail.spell).toEqual({ subschool: 'sound',
      descriptors: ['death', 'sonic'], instantaneous: true,
      tradition: 'arcane', level: 9, range: 'close', school: 'necromancy', resistance: true });
    expect(deathWail.spell).toEqual({ subschool: 'sound',
      descriptors: ['death', 'sonic'], instantaneous: true,
      tradition: 'divine', level: 9, range: 'close', school: 'necromancy', domain: 'death', domainOnly: true, resistance: true });
    expect(Creation.spellbook('arcane', 8, 'necromancy')).toContain('horrid_wilting');
    expect(Creation.spellbook('divine', 8, 'ocean')).toContain('horrid_wilting_ocean');
    expect(Creation.spellbook('arcane', 9, 'necromancy')).toContain('wail_of_the_banshee');
    expect(Creation.spellbook('divine', 9, 'death')).toContain('wail_of_the_banshee_death');

    for (const withering of [cast('horrid_wilting', 15, 8), cast('horrid_wilting_ocean', 15, 8, 'cleric')]) {
      const hits = withering.events.filter(event => event.type === 'damage' && event.damageType === 'untyped');
      const saves = withering.events.filter(event => event.type === 'save' && !event.against);
      expect(hits.map(event => event.type === 'damage' && event.target).sort()).toEqual(['g1', 'g2', 'g3']);
      expect(saves.length).toBe(3);
      expect(saves.every(event => event.type === 'save' && event.kind === 'fortitude'
        && event.difficulty === 21)).toBe(true);
      expect(withering.battle.state.combatants
        .find(fighter => fighter.id === withering.casterId)!.slots!.at(-1)).toBe(0);
    }

    for (const banshee of [cast('wail_of_the_banshee', 17, 9),
      cast('wail_of_the_banshee_death', 17, 9, 'cleric')]) {
      const deathSaves = banshee.events.filter(event => event.type === 'save' && !event.against);
      expect(deathSaves.length).toBe(3);
      expect(deathSaves.every(event => event.type === 'save' && event.kind === 'fortitude'
        && event.difficulty === 22)).toBe(true);
      for (const event of deathSaves) {
        if (event.type !== 'save') { continue; }
        const target = banshee.battle.state.combatants.find(fighter => fighter.id === event.target)!;
        expect(target.hp > 0).toBe(event.success);
      }
      expect(banshee.battle.state.combatants.find(fighter => fighter.id === banshee.casterId)!.slots!.at(-1)).toBe(0);
    }
  });
});
