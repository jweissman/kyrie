import { describe, expect, it } from 'bun:test';
import { AbilityUse } from '../src/ability-use';
import { Battle, type Fighter } from '../src/arena';
import { FieldUse } from '../src/campaign/field-use';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { Positions } from '../src/rules/positions';
import { SpellModes } from '../src/rules/spell-modes';
import { adept, foe, lookup, trial } from './support/spell-trial';

const ally = (id = 'ally') => ({ ...foe(id), team: 'fighters' as const });
const held = (f: Fighter, id: string) => f.statuses.find(s => s.id === id);
const fight = (id: string, others: Fighter[], level = 11) => new Battle({
  id, combatants: [adept([id], level), ...others], abilities: Content.abilities
}, 'passage', 60);
const cast = (b: Battle, ability: string, target: string) => {
  const command = b.legalCommands().find(c => c.ability === ability && c.target === target);
  expect(command, ability + ' on ' + target).toBeDefined();
  return b.step(command!);
};

describe('wizard supplements in battle', () => {
  it('uses current health to choose one power word clock and never offers an immune body', () => {
    expect(FieldUse.hostile('power_word_petrify')).toBeFalse();
    for (const [word, status] of [['fatigue', 'srd_fatigued'], ['sicken', 'sickened_gaze'],
      ['deafen', 'deafened'], ['petrify', 'petrified']] as const) {
      const id = 'power_word_' + word;
      for (const hp of [25, 26, 50, 51, 100]) {
        const first = { ...foe(), hp }, other = { ...foe('other'), hp: 101 };
        const b = fight(id, [first, other, { ...foe('dead'), hp, traits: ['undead'] }], 17);
        expect(b.legalCommands().filter(c => c.ability === id).map(c => c.target)).toEqual(['foe']);
        const events = trial(adept([id]), [first]);
        events.cast(id, first.id);
        expect(events.context.events.some(e => e.type === 'save')).toBeFalse();
        const s = held(first, status)!;
        if (word === 'petrify' || (word === 'deafen' && hp === 25)) {
          expect(s.clock).toBe('until-removed');
          expect(!!s.dispellable).toBe(word === 'deafen');
        } else {
          const scale = hp <= 25 ? 600 : hp <= 50 ? 10 : 1;
          expect([2, 3, 4, 5]).toContain(s.remaining / scale);
        }
      }
    }
  });
  it('keeps the caster invisible through the surge even if the victim saves', () => {
    const id = 'blinding_color_surge';
    for (const roll of [1, 20]) {
      const mage = adept([id, 'magic_missile'], 6), target = foe();
      const { context, cast: next } = trial(mage, [target]);
      const dice = new Expressions('flash');
      const number = dice.number.bind(dice);
      dice.number = (s, values) => s === '1d20' ? roll : number(s, values);
      AbilityUse.perform(lookup(id), target.id, dice, context);
      expect(!!held(target, 'blinded')).toBe(roll === 1);
      expect(held(mage, 'invisible')?.remaining).toBe(6);
      next('magic_missile', target.id);
      expect(held(mage, 'invisible')).toBeUndefined();
    }
  });
  it('uses one Will save for both shadow effects and keeps concealment on its own clock', () => {
    const id = 'shadow_binding', mage = adept([id, 'veil_of_shadow'], 8), a = foe(), b = foe('other', 80);
    const { cast, context } = trial(mage, [a, b]);
    cast('veil_of_shadow');
    expect(held(mage, 'concealed')?.remaining).toBe(80);
    expect(Effects.modifiers(mage).concealment).toBe(20);
    cast(id, a.id);
    expect(context.events.filter(e => e.type === 'save')).toHaveLength(2);
    expect(held(a, 'dazed')?.remaining).toBe(1);
    expect(held(a, 'entangled')?.remaining).toBe(8);
    expect(held(b, 'dazed') ?? held(b, 'entangled')).toBeUndefined();
  });
  it('uses the stronger spell enhancement independently for each physical score', () => {
    const mage = adept(['animalistic_power', 'animalistic_power_mass'], 13), a = ally(), b = ally('second');
    const { cast } = trial(mage, [a, b]);
    cast('animalistic_power', a.id);
    expect(Effects.modifiers(a).attributes).toMatchObject({ strength: 2, dexterity: 2, constitution: 2 });
    a.statuses.push({ id: 'strengthened', amount: 4, remaining: 2 }, { id: 'srd_enduring', remaining: 1 });
    cast('animalistic_power_mass', b.id);
    expect(Effects.modifiers(a).attributes).toMatchObject({ strength: 4, dexterity: 2, constitution: 4 });
    expect(held(b, 'animal_power')?.remaining).toBe(130);
    a.statuses = a.statuses.filter(s => s.id === 'animal_power');
    expect(Effects.modifiers(a).attributes?.strength).toBe(2);
  });
  it('gives allies in the caster’s rank sight and the selected rank flight', () => {
    const mage = adept(['darkvision_mass', 'fly_mass'], 9), a = ally(), b = { ...ally('second'), rank: 'rear' as const };
    b.statuses.push({ id: 'resistant_to_spells', amount: 80, remaining: 20 });
    const { cast, context } = trial(mage, [a, b]);
    cast('darkvision_mass');
    expect(context.events.some(e => e.type === 'resist')).toBeFalse();
    for (const f of [mage, b]) { expect(held(f, 'dark_sighted')).toMatchObject({ clock: 'world-time', remaining: 54 }); }
    expect(held(a, 'dark_sighted')).toBeUndefined();
    cast('fly_mass', a.id);
    expect(held(a, 'flight')?.remaining).toBe(90);
    expect(held(b, 'flight')).toBeUndefined();
  });
  it('wards a travelling company at one cost even with a companion named first', () => {
    const catalog = ItemCatalog.canon, content = new Content('on the road');
    const mage = content.createCreature(catalog, 'mage', { raceId: 'human', classId: 'mage', level: 11 });
    mage.base.abilities.push('darkvision_mass', 'resist_energy_mass');
    mage.state.ready![3] = ['darkvision_mass', 'resist_energy_mass'];
    mage.state.prepared![3] = [...mage.state.ready![3]!];
    mage.state.slots![3] = 2;
    const company = ['guide', 'scout'].map(id => content.createCreature(catalog, id,
      { raceId: 'human', classId: 'warrior' }));
    const store = new CreatureStore(catalog, [mage, ...company]);
    const ids = ['mage', 'guide', 'scout'];
    for (const ability of ['darkvision_mass', 'resist_energy_mass__cold']) {
      expect(FieldUse.safe(ability)).toBeTrue();
      FieldUse.perform(store, ids, { ability, caster: 'mage', target: 'guide', seed: 'road' });
    }
    for (const id of ids) {
      expect(store.get(id).state.conditions).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: 'dark_sighted', remaining: 66, clock: 'world-time' }),
        expect.objectContaining({ id: 'ward_cold', amount: 3 })
      ]));
    }
    expect(store.get('mage').state.slots![3]).toBe(0);
  });
  it('takes the chosen humanoid first, even over budget, then fits the lightest others', () => {
    const id = 'charm_person_mass';
    for (const level of [9, 11]) {
      const heavy = { ...foe(), level }, small = foe('small'), other = { ...foe('b'), level: 2 };
      const { cast, context } = trial(adept([id], 5), [heavy, other, small]);
      cast(id, heavy.id);
      expect(context.events.flatMap(e => e.type === 'save' ? [e.target] : []))
        .toEqual(level === 9 ? ['foe', 'small'] : ['foe']);
    }
  });
  it('chooses one energy for the whole group and spends a single fourth-level slot', () => {
    const id = 'resist_energy_mass';
    for (const choice of [id, ...SpellModes.choices([id])]) {
      const type = choice.split('__')[1] ?? 'fire';
      for (const level of [7, 10, 11]) {
        const b = fight(id, [ally(), ally('second'), foe()], level);
        cast(b, choice, 'ally');
        const [mage, a, other] = b.state.combatants;
        expect(mage!.slots![3]).toBe(1);
        for (const f of [a!, other!]) {
          expect(Effects.modifiers(f).resist).toEqual({ [type]: level < 11 ? 20 : 30 });
        }
      }
    }
  });
});

describe('tactical teleportation', () => {
  it('changes the occupants of a burst without leaving the fight or spending a second slot', () => {
    const id = 'dimension_hop', b = fight(id, [ally(), foe()]);
    expect(b.legalCommands().some(c => c.ability === id && c.target === 'ally')).toBeFalse();
    const events = cast(b, id + '__rear', 'ally');
    expect(events.some(e => e.type === 'shift' && e.detail === 'rear')).toBeTrue();
    const fs = b.state.combatants;
    expect(Positions.caught(fs[0]!, 'foe', 'burst', fs).map(f => f.id)).toEqual(['foe']);
    expect(fs[0]!.slots![1]).toBe(1);
    expect(b.state.outcome).toBeNull();
  });
  it('brings the front to the caster and caps Dimension Step by caster level', () => {
    for (const id of ['dimension_step', 'regroup']) {
      const lead = ally('c');
      lead.statuses.push({ id: 'resistant_to_spells', amount: 80, remaining: 20 });
      const b = fight(id, [ally(), ally('b'), lead, foe()], 6);
      const events = cast(b, id === 'regroup' ? id : id + '__rear', 'c');
      const shifted = events.flatMap(e => e.type === 'shift' ? [e.target] : []);
      if (id === 'regroup') {
        expect(b.state.combatants.filter(f => f.team === 'fighters')
          .every(f => Positions.zone(f, b.state.combatants) === 'fighters')).toBeTrue();
      }
      expect(shifted).toEqual(id === 'regroup' ? ['c', 'ally', 'b'] : ['c', 'ally']);
      expect(events.some(e => e.type === 'save')).toBeFalse();
    }
  });
});

describe('nonlethal damage', () => {
  it('staggers at current health, knocks out above it and wakes on healing even at full HP', () => {
    const mage = adept([]), target = { ...foe(), hp: 10, maxHp: 10 };
    const { context } = trial(mage, [target]);
    target.statuses.push({ id: 'haste', remaining: 10 });
    const harm = (amount: number) => Effects.damage(target, { amount, type: 'nonlethal' }, context);
    expect(Battle.actionsOf(target)).toBe(2);
    harm(10);
    expect(target.nonlethal).toBe(10);
    expect(Battle.actionsOf(target)).toBe(1);
    harm(2);
    expect(target.hp).toBe(10);
    expect(target.nonlethal).toBe(12);
    Effects.apply({ kind: 'heal', target: 'ally', amount: { kind: 'literal', value: 5 } }, target, 5, context);
    expect([target.hp, target.nonlethal]).toEqual([10, 7]);
    expect(Battle.actionsOf(target)).toBe(2);
    Effects.damage(target, { amount: 4, type: 'untyped' }, context);
    expect([target.hp, target.nonlethal]).toEqual([6, 7]);
    Effects.hp(target, 8, context, { healing: true });
    expect(target.hp).toBe(10);
    expect(target.nonlethal).toBeUndefined();
    expect(context.events.some(e => e.type === 'death')).toBeFalse();
  });
  it('wins a fight with Whelm while leaving the fallen foe alive', () => {
    const b = fight('whelm', [{ ...foe(), hp: 1 }]);
    const events = cast(b, 'whelm', 'foe');
    expect(b.state.outcome).toBe('fighters');
    expect(b.state.combatants[1]!.hp).toBe(1);
    expect(b.state.combatants[1]!.nonlethal).toBeGreaterThan(1);
    expect(events.some(e => e.type === 'death')).toBeFalse();
  });
  it('spares allies with the mass spell and catches them in a cone', () => {
    for (const id of ['whelm_mass', 'whelming_blast']) {
      const mage = adept([id]), friend = ally(), a = foe(), b = foe('other');
      const corpse = { ...foe('corpse'), traits: ['undead'] };
      const { context } = trial(mage, [friend, a, b, corpse]);
      const dice = new Expressions('whelm'), number = dice.number.bind(dice);
      dice.number = (s, values) => s === '1d20' ? 1 : number(s, values);
      AbilityUse.perform(lookup(id), a.id, dice, context);
      const affected = id === 'whelm_mass' ? [a, b] : [friend, a, b];
      expect(context.events.filter(e => e.type === 'save')).toHaveLength(affected.length);
      for (const f of affected) {
        expect(f.nonlethal).toBeGreaterThanOrEqual(id === 'whelm_mass' ? 10 : 5);
        expect(f.hp).toBe(f.maxHp);
      }
      expect(corpse.nonlethal).toBeUndefined();
      if (id === 'whelm_mass') { expect(friend.nonlethal).toBeUndefined(); }
    }
  });
});
