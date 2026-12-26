import { describe, expect, it } from 'bun:test';
import { AbilityUse } from '../src/ability-use';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import { Creation } from '../src/rules/creation';
import { adept, foe, lookup, trial } from './support/spell-trial';
import studies from '../data/catalog/spell-studies.json';

describe('evocation from cantrips to ninth level', () => {
  it('teaches three different evocations of the right level at every step', () => {
    expect(studies.evocation).toHaveLength(10);
    for (const [level, lessons] of studies.evocation.entries()) {
      expect(new Set(lessons.map(id => lookup(id).name)).size).toBe(3);
      for (const id of lessons) {
        expect(lookup(id).spell).toMatchObject({ level, tradition: 'arcane', school: 'evocation' });
        expect(Creation.spellbook('arcane', level, 'evocation')).toContain(id);
      }
    }
  });
  it('lifts Darkness on one ally without breaking Blur or exposing the rest of the rank', () => {
    const mage = adept(['create_darkness_arcane', 'daylight_arcane']);
    const ally = { ...adept([]), id: 'ally' }, enemy = foe();
    const { cast, context } = trial(mage, [ally, enemy]);
    Effects.apply({ kind: 'apply', status: 'concealed', duration: 5, target: 'ally' }, ally, 0, context);
    cast('create_darkness_arcane', enemy.id);
    expect(ally.statuses.map(s => s.id)).toEqual(['concealed', 'in_darkness']);
    expect(Effects.modifiers(ally).concealment).toBe(20);
    cast('daylight_arcane', ally.id);
    expect(ally.statuses.map(s => s.id)).toEqual(['concealed', 'lit']);
    expect(enemy.statuses.map(s => s.id)).toEqual(['in_darkness']);
  });
  it('halves cold and burns a melee attacker, sparing a distant archer', () => {
    const mage = adept(['fire_shield'], 17), foe1 = { ...foe(), strength: 90, dexterity: 90 };
    const { cast, context } = trial(mage, [foe1]);
    cast('fire_shield');
    expect(mage.statuses).toContainEqual(expect.objectContaining({ id: 'warm_shield', remaining: 17 }));
    Effects.damage(mage, { type: 'cold', amount: 20, triggers: false }, { ...context, actor: foe1 });
    expect(mage.hp).toBe(190);
    mage.dexterity = 10;
    const hit = (missile: boolean) => {
      foe1.equipment.weapon.missile = missile;
      for (let i = 0; i < 4; i++) {
        if (AbilityUse.attack(foe1, mage, { ...context, actor: foe1 })) { return; }
      }
      throw new Error('No blow landed');
    };
    hit(true);
    expect(foe1.hp).toBe(300);
    hit(false);
    expect(300 - foe1.hp).toBeGreaterThanOrEqual(16);
    expect(300 - foe1.hp).toBeLessThanOrEqual(21);
    const after = foe1.hp;
    foe1.statuses.push({ id: 'resistant_to_spells', remaining: 1, amount: 99 });
    hit(false);
    expect(foe1.hp).toBe(after);
    expect(context.events.some(e => e.type === 'resist' && e.target === foe1.id && !e.success)).toBe(true);
  });
  it('gives cover against the chosen attacker alone and only to the caster', () => {
    const mage = adept(['interposing_hand'], 9), first = foe(), other = foe('other');
    const need = (attacker: typeof first, defender: typeof mage) =>
      Fighting.attack(Effects.combatant(attacker), Effects.combatant(defender), () => 10).need;
    const before = [need(first, mage), need(other, mage), need(first, other)] as const;
    trial(mage, [first, other]).cast('interposing_hand', first.id);
    expect(first.statuses).toContainEqual(expect.objectContaining({ id: 'interposed', by: mage.id, remaining: 9 }));
    expect([need(first, mage), need(other, mage), need(first, other)]).toEqual([before[0]! + 4, before[1], before[2]]);
    const touch = () => Fighting.touch(Effects.combatant(first), Effects.combatant(mage), () => 10, true).need;
    const sheltered = touch();
    first.statuses.find(s => s.id === 'interposed')!.remaining = 0;
    Effects.expire(first, s => s.id === 'interposed', trial(mage, [first]).context);
    expect(need(first, mage)).toBe(before[0]);
    expect(touch()).toBe(sheltered - 4);
  });
  it('makes a fresh contact and grapple check each turn and hurts only on a win', () => {
    const mage = adept(['crushing_hand']), victim = foe(), other = foe('other');
    const { cast, context } = trial(mage, [victim, other], 'gauntlet');
    cast('crushing_hand', victim.id);
    expect(victim.statuses).toContainEqual(expect.objectContaining({ id: 'crushing_grip', remaining: 17 }));
    for (const strength of [1, 190]) {
      victim.strength = strength;
      const hp = victim.hp, start = context.events.length;
      Effects.turnEnd(victim, context);
      const events = context.events.slice(start);
      expect(events.filter(e => e.type === 'attack')).toHaveLength(1);
      expect(events.find(e => e.type === 'check')).toMatchObject({ skill: 'grapple', success: strength === 1 });
      if (strength === 1) {
        expect(hp - victim.hp).toBeGreaterThanOrEqual(14);
        expect(hp - victim.hp).toBeLessThanOrEqual(24);
      } else { expect(victim.hp).toBe(hp); }
    }
    expect(other.hp).toBe(300);
  });
  it('rolls twice for Earthquake even when the falling rock is dodged', () => {
    for (const id of ['earthquake', 'earthquake_divine']) {
      const caster = adept([id]), quick = { ...foe(), dexterity: 100 };
      if (id.endsWith('_divine')) { caster.classId = 'cleric'; }
      const { cast, context } = trial(caster, [quick]);
      cast(id, quick.id);
      const saves = context.events.filter(e => e.type === 'save');
      expect(saves).toHaveLength(2);
      expect(saves.every(e => e.success && e.difficulty === 15)).toBe(true);
      expect(quick.hp).toBeGreaterThanOrEqual(276);
      expect(quick.hp).toBeLessThan(300);
    }
  });
  it('makes an eighth-level choice between a blinding burst, a freezing ray and a stunning cone', () => {
    const blind = foe(), deaf = foe(), cold = foe();
    for (const [id, target] of [['sunburst_arcane', blind], ['greater_shout', deaf], ['polar_ray', cold]] as const) {
      trial(adept([id]), [target]).cast(id, target.id);
      expect(target.hp).toBeLessThan(300);
    }
    expect(blind.statuses.some(s => s.id === 'blinded')).toBe(true);
    expect(deaf.statuses.some(s => s.id === 'deafened')).toBe(true);
    expect(cold.statuses).toEqual([]);
  });
});
