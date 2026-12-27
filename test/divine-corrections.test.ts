import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import type { Fighter } from '../src/model';
import { MechanicsText } from '../src/presentation/mechanics-text';
import { SaveOutcome } from '../src/rules/save-outcome';
import { adept, foe, lookup, trial } from './support/spell-trial';

const priest = (id: string) => ({ ...adept([id]), classId: 'cleric', wisdom: 22, strength: 90 });
const friend = () => ({ ...foe('friend'), team: 'fighters' as const });
const holds = (f: Fighter) => f.statuses.map(s => s.id);
const afflict = (f: Fighter, ...ids: string[]) => f.statuses.push(...ids.map(id => ({ id, remaining: 3 })));

describe('clerical prayers in the press', () => {
  it('measures the hit point limits of Harm, Heal and Mass Heal against the SRD', () => {
    for (const id of ['harm', 'heal', 'mass_heal']) {
      const row = SpellFidelity.row(id, SpellFidelity.map[id]!);
      expect(row.dice.verdict, id).toBe('exact');
      expect(row.grades, id).toEqual({ structural: 'pass', resolution: 'pass', identity: 'proved' });
    }
  });
  it('a Will save against Harm preserves the last hit point', () => {
    const saved = foe('saved', 100);
    saved.hp = 21;
    const { cast, context } = trial(priest('harm'), [saved]);
    cast('harm', saved.id);
    expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ difficulty: 22, success: true }]);
    expect(context.events.filter(e => e.type === 'damage')).toMatchObject([{ amount: 20, rolled: 150, modifiers: { halfSave: true } }]);
    expect(saved.hp).toBe(1);
    const damage = lookup('harm').effects[0]!;
    expect(() => SaveOutcome.validate({ ...damage, save: { ...damage.save!, success: 'negate' } })).toThrow();
  });
  it('Harm touches the living and heals an undead companion without a save', () => {
    const victim = foe(), dead = { ...friend(), traits: ['undead'], hp: 10 };
    const { cast, context } = trial(priest('harm'), [victim, dead]);
    context.castingLevel = 11;
    cast('harm', victim.id);
    expect(victim.hp).toBe(190);
    expect(context.events.some(e => e.type === 'attack' && e.touch)).toBe(true);
    cast('harm', dead.id);
    expect(dead.hp).toBe(120);
    expect(context.events.filter(e => e.type === 'save')).toHaveLength(1);
  });
  it('Heal clears daze and blindness while Restoration returns lost levels', () => {
    for (const id of ['heal', 'mass_heal']) {
      const patient = friend();
      patient.hp = 10;
      afflict(patient, 'dazed', 'blinded', 'color_blinded', 'drained', 'blessed');
      trial(priest(id), [patient]).cast(id, patient.id);
      expect(patient.hp).toBe(id === 'heal' ? 160 : 180);
      expect(holds(patient), id).toEqual(['drained', 'blessed']);
    }
    const patient = friend();
    patient.hp = 40;
    afflict(patient, 'drained', 'fatigue', 'insane', 'poisoned');
    trial(priest('major_restoration'), [patient]).cast('major_restoration', patient.id);
    expect(holds(patient)).toEqual(['poisoned']);
    expect(patient.hp).toBe(40);
  });
  it('remedies reach filth fever, shaken companions and both forms of Slow', () => {
    const patient = friend();
    afflict(patient, 'filth_fever', 'fear', 'srd_shaken', 'slow', 'srd_slowed');
    for (const id of ['cleanse', 'remove_fear', 'freedom']) {
      trial(priest(id), [patient]).cast(id, patient.id);
    }
    expect(holds(patient)).toEqual(['heartened']);
  });
  it('Darkness conceals both sides and Daylight sheds light without damage', () => {
    const ally = friend(), enemy = foe();
    const { cast, context } = trial(priest('create_darkness'), [ally, enemy]);
    cast('create_darkness', enemy.id);
    for (const f of [ally, enemy]) { expect(holds(f)).toEqual(['in_darkness']); }
    expect(context.events.some(e => e.type === 'save')).toBe(false);
    trial(priest('daylight'), [ally, enemy]).cast('daylight', ally.id);
    expect(holds(ally)).not.toContain('in_darkness');
    expect(holds(enemy)).toContain('in_darkness');
    expect(holds(ally)).toContain('lit');
    expect(ally.statuses.find(s => s.id === 'lit')).toMatchObject({ remaining: 17, clock: 'world-time' });
    expect(enemy.hp).toBe(300);
  });
  it('one Reflex save halves Sunburst and preserves sight', () => {
    const dead = { ...foe(), traits: ['undead'] }, quick = { ...foe('quick'), dexterity: 100 };
    const { cast, context } = trial(priest('sunburst'), [dead, quick]);
    cast('sunburst', dead.id);
    expect(context.events.filter(e => e.type === 'save')).toHaveLength(2);
    expect(dead.statuses.find(s => s.id === 'blinded')).toMatchObject({ clock: 'until-removed' });
    expect(dead.statuses.find(s => s.id === 'blinded')?.dispellable).toBeFalsy();
    expect(holds(quick)).not.toContain('blinded');
    expect(dead.hp).toBeLessThan(264);
    expect(quick.hp).toBeGreaterThanOrEqual(282);
  });
  it('Holy Wrath spares the good and blinds only evil creatures', () => {
    const good = { ...foe('good'), alignment: 'lawful good' as const };
    const neutral = { ...foe('neutral'), alignment: 'neutral' as const };
    const evil = { ...foe('evil'), alignment: 'chaotic evil' as const };
    const { cast, context } = trial(priest('holy_wrath'), [good, neutral, evil]);
    cast('holy_wrath', evil.id);
    expect(context.events.filter(e => e.type === 'save')).toHaveLength(2);
    expect(good.hp).toBe(300);
    expect(neutral.hp).toBeLessThan(300);
    expect(holds(neutral)).toEqual([]);
    expect(evil.statuses).toMatchObject([{ id: 'blinded', remaining: 1 }]);
    const offered = (f: Fighter) => {
      const battle = new Battle({ id: 'wrath', combatants: [priest('holy_wrath'), f], abilities: Content.abilities }, 'law');
      return battle.legalCommands().some(c => c.ability === 'holy_wrath');
    };
    expect(offered(neutral)).toBe(true);
    expect(offered(good)).toBe(false);
    expect(MechanicsText.gist(lookup('holy_wrath'))).toContain('Neutral creatures take half damage');
  });
  it('a single Fortitude save protects against the poison in Cloudkill', () => {
    const hardy = foe('hardy', 1, 100);
    const { cast, context } = trial(priest('cloudkill'), [hardy]);
    cast('cloudkill', hardy.id);
    expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ difficulty: 21, success: true }]);
    expect(holds(hardy)).toEqual([]);
  });
  it('one save prevents the conditions of Plague Wave or Lovebomb', () => {
    for (const id of ['plague_wave', 'lovebomb']) {
      const hardy = foe('hardy', 100, 100);
      const { cast, context } = trial(priest(id), [hardy]);
      cast(id, hardy.id);
      expect(context.events.filter(e => e.type === 'save'), id).toMatchObject([{ success: true }]);
      expect(hardy.hp).toBeLessThan(300);
      expect(holds(hardy), id).toEqual([]);
    }
  });
  it('the three mass blessings each reach one ally per caster level within a rank', () => {
    for (const id of ['bulls_strength_mass', 'owls_wisdom_mass', 'eagles_splendor_mass']) {
      const first = friend(), last = { ...friend(), id: 'last' };
      const { cast, context } = trial(priest(id), [first, last, foe()]);
      context.castingLevel = 1;
      cast(id, last.id);
      expect(last.statuses, id).toMatchObject([{ remaining: 10 }]);
      expect(first.statuses, id).toEqual([]);
    }
  });
});
