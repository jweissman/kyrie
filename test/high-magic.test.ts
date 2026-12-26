import { describe, expect, it } from 'bun:test';
import { HarmAhead } from '../src/harm-ahead';
import { Reckoned } from '../src/reckoned';
import { Canon } from '../src/canon/canon';
import snapshot from '../data/sources/orsino/registry.json';
import { Effects } from '../src/effects';
import { SpellTargets } from '../src/rules/spell-targets';
import { HitDicePool } from '../src/rules/hit-dice-pool';
import type { Fighter } from '../src/model';
import { adept, content, foe, lookup, trial } from './support/spell-trial';

const names = (f: Fighter) => f.statuses.map(s => s.id);
const target = (level: number, id = 'victim'): Fighter => ({ ...foe(id), level, alignment: 'neutral' });
const priest = (id: string) => ({ ...adept([id]), classId: 'cleric', wisdom: 22 });

describe('high magic of the two spellbooks', () => {
  it('keeps both Orsino techniques and every spell in the two source lists playable', () => {
    const all = new Map(Canon.allAbilities().map(([id, a]) => [a.source?.orsino, id]));
    const records = snapshot.entries.filter(e => ['arcaneSpell', 'divineSpell'].includes(e.family));
    expect(records).toHaveLength(285);
    for (const { id } of records) {
      const ability = lookup(all.get(id)!);
      expect(ability, id).toBeDefined();
      expect(!!ability.spell, id).toBe(!['divineSpell:chant', 'divineSpell:meditate'].includes(id));
    }
  });
  it('caps Freezing Sphere at fifteen dice and uses eights against water elementals', () => {
    const mage = adept(['freezing_sphere']), man = foe();
    const water = content.creature('elemental/water_element', 'water', 'goblins', 4);
    const spell = lookup('freezing_sphere'), known = new Reckoned(mage);
    const hit = spell.effects[0]!;
    if (hit.kind !== 'damage') { throw new Error('Expected a cold burst'); }
    expect([man, water].map(f => known.highest(SpellTargets.damage(hit, f)))).toEqual([90, 120]);
    // The elemental resists half the cold.
    expect([man, water].map(f => HarmAhead.of(spell, known, f)?.[1])).toEqual([90, 60]);
    const { context, cast } = trial(mage, [man, water]);
    cast('freezing_sphere', man.id);
    expect(context.events.flatMap(e => e.type === 'save' ? [[e.target, e.difficulty]] : []))
      .toEqual([['foe', 22], ['water', 22]]);
  });
  it('compares each listener with the caster and spares creatures of the word’s alignment', () => {
    for (const [id, spared, first, second, third] of [
      ['holy', 'lawful good', 'deafened', 'blinded', 'paralyzed'],
      ['dictum', 'lawful evil', 'deafened', 'srd_slowed', 'paralyzed'],
      ['word_of_chaos', 'chaotic good', 'deafened', 'stun', 'confused'],
      ['blasphemy', 'neutral evil', 'dazed', 'sapped', 'paralyzed'],
    ] as const) {
      const safe = { ...target(1, 'safe'), alignment: spared };
      const friend = { ...target(8, 'friend'), team: 'fighters' as const };
      const listeners = [14, 13, 12, 9, 8, 4, 3].map(n => target(n, String(n)));
      const caster = priest(id), spell = trial(caster, [...listeners, friend, safe]);
      spell.context.castingLevel = 13;
      spell.cast(id, '13');
      expect(listeners.map(names), id).toEqual([[], [first], [second, first], [second, first],
        [third, second, first], [third, second, first], []]);
      expect(names(friend), id).toEqual([third, second, first]);
      expect(friend.statuses[0]!.remaining % 10).toBe(0);
      expect(listeners.map(f => f.hp), id).toEqual([300, 300, 300, 300, 300, 300, 0]);
      expect(safe.hp).toBe(300);
      expect(names(safe)).toEqual([]);
      expect(spell.context.events.some(e => e.type === 'save')).toBe(false);
    }
  });
  it('offers no Holy Word against deaf listeners or those beyond the caster’s reach', () => {
    const caster = priest('holy'), listener = target(17);
    const aims = () => HitDicePool.aims(lookup('holy'), caster, [listener], [caster, listener]);
    expect(aims()).toEqual([listener]);
    listener.statuses.push({ id: 'deafened', remaining: 3 });
    expect(aims()).toEqual([]);
    listener.statuses = [];
    listener.level++;
    expect(aims()).toEqual([]);
    expect(() => HitDicePool.validateRange({ ...lookup('holy').effects[0]!, targetHitDice: { casterMinus: -1 } }))
      .toThrow('Invalid caster level threshold');
  });
  it('drains two to eight levels by touch and respects Death Ward', () => {
    for (const id of ['energy_drain_spell', 'energy_drain_divine']) {
      const victim = target(12), shielded = target(12, 'shielded');
      shielded.statuses.push({ id: 'death_ward', remaining: 8 });
      const caster = id === 'energy_drain_spell' ? adept([id]) : priest(id);
      trial(caster, [victim]).cast(id, victim.id);
      expect(12 - victim.level).toBeGreaterThanOrEqual(2);
      expect(12 - victim.level).toBeLessThanOrEqual(8);
      expect(names(victim)).toContain('drained');
      trial(caster, [shielded]).cast(id, shielded.id);
      expect(shielded.level).toBe(12);
    }
  });
  it('leaves ten dice of damage on a successful save against Destruction', () => {
    for (const constitution of [1, 100]) {
      const victim = foe('foe', 1, constitution);
      trial(priest('destruction'), [victim]).cast('destruction', victim.id);
      if (constitution === 1) { expect(victim.hp).toBe(0); }
      else { expect(victim.hp).toBeGreaterThanOrEqual(240); expect(victim.hp).toBeLessThanOrEqual(290); }
    }
  });
  it('lets a greater dispel overcome a spell beyond the ordinary cap', () => {
    const dispelled = (id: string, level: number) => {
      const victim = target(10);
      victim.statuses.push({ id: 'warded', remaining: 4, dispellable: true, casterLevel: level });
      trial(adept([id], 24), [victim], 'dawn').cast(id, victim.id);
      return !names(victim).includes('warded');
    };
    expect(dispelled('dispel_magic', 20)).toBe(false);
    expect(dispelled('greater_dispel_magic', 20)).toBe(true);
    expect(dispelled('greater_dispel_magic', 30)).toBe(false);
  });
  it('grants one Constitution bonus even when both versions of Endurance are cast', () => {
    const ally = { ...foe('friend'), team: 'fighters' as const }, before = Effects.scores(ally).constitution;
    const caster = adept(['bears_endurance_arcane', 'bears_endurance_mass_arcane']);
    const { cast } = trial(caster, [ally]);
    cast('bears_endurance_arcane', ally.id);
    expect(Effects.scores(ally).constitution).toBe(before + 4);
    cast('bears_endurance_mass_arcane', ally.id);
    expect(Effects.scores(ally).constitution).toBe(before + 4);
    expect(ally.statuses[0]!.remaining).toBe(170);
  });
  it('trades agility for strength and adamantine protection in an iron body', () => {
    const mage = adept(['iron_body']), before = Effects.scores(mage);
    trial(mage, [foe()]).cast('iron_body');
    expect(Effects.scores(mage).strength).toBe(before.strength + 6);
    expect(Effects.scores(mage).dexterity).toBe(before.dexterity - 6);
    expect(Effects.modifiers(mage).reduces).toEqual({ amount: 15, unless: ['adamantine'] });
    expect(mage.statuses[0]!.remaining).toBe(170);
  });
  it('ends a forced dance with Freedom', () => {
    const caster = { ...adept(['irresistible_dance']), strength: 90 }, dancer = foe();
    trial(caster, [dancer]).cast('irresistible_dance', dancer.id);
    expect(Effects.modifiers(dancer).noActions).toBe(true);
    expect(dancer.statuses[0]!.remaining).toBeGreaterThanOrEqual(2);
    expect(dancer.statuses[0]!.remaining).toBeLessThanOrEqual(5);
    dancer.team = 'fighters';
    trial(adept(['freedom']), [dancer]).cast('freedom', dancer.id);
    expect(names(dancer)).toEqual([]);
  });
  it('exhausts the living and lets Regenerate lift the penalty and mend wounds', () => {
    const victim = foe(), dead = { ...foe('dead'), traits: ['undead'] };
    const strength = Effects.scores(victim).strength;
    trial(adept(['waves_of_fatigue']), [victim, dead]).cast('waves_of_fatigue', victim.id);
    expect(Effects.scores(victim).strength).toBe(strength - 2);
    trial(adept(['waves_of_exhaustion']), [victim, dead]).cast('waves_of_exhaustion', victim.id);
    expect(Effects.scores(victim).strength).toBe(strength - 6);
    expect(names(dead)).toEqual([]);
    victim.hp = 1;
    victim.team = 'fighters';
    trial(priest('regenerate'), [victim]).cast('regenerate', victim.id);
    expect(victim.hp).toBeGreaterThanOrEqual(22);
    expect(victim.hp).toBeLessThanOrEqual(50);
    expect(names(victim)).toEqual([]);
  });
});
