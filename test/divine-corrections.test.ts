import { AbilityUse } from '../src/ability-use';
import { KindDefenses } from '../src/kind-defenses';
import { SpellTargets } from '../src/rules/spell-targets';
import { Effects } from '../src/effects';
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
  it('checks the cleric’s curse by touch and the mage’s blindness at range before a lasting affliction', () => {
    for (const [id, status, kind, dc] of [['curse', 'cursed', 'will', 19],
      ['cause_blindness', 'blinded', 'fortitude', 18]] as const) {
      const actor = id === 'curse' ? priest(id) : adept([id]), target = foe(), saved = foe('saved', 90, 90);
      const { cast, context } = trial(actor, [target, saved]);
      cast(id, target.id);
      cast(id, saved.id);
      expect(context.events.filter(e => e.type === 'attack' && e.touch)).toHaveLength(id === 'curse' ? 2 : 0);
      expect(context.events.filter(e => e.type === 'save')).toMatchObject([
        { kind, difficulty: dc, success: false }, { kind, difficulty: dc, success: true }]);
      expect(target.statuses).toMatchObject([{ id: status, clock: 'until-removed' }]);
      expect(saved.statuses).toHaveLength(0);
    }
  });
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
  it('the three mass blessings use the same allowance and score increase in both books', () => {
    for (const [name, score] of [['bulls_strength_mass', 'strength'], ['owls_wisdom_mass', 'wisdom'],
      ['eagles_splendor_mass', 'charisma']] as const) {
      for (const id of [name, name + '_arcane']) {
        const first = friend(), last = { ...friend(), id: 'last' }, before = Effects.scores(last)[score];
        const caster = id === name ? priest(id) : adept([id]);
        const { cast, context } = trial(caster, [first, last, foe()]);
        context.castingLevel = 1;
        cast(id, last.id);
        expect(Effects.scores(last)[score], id).toBe(before + 4);
        expect(last.statuses, id).toMatchObject([{ remaining: 10 }]);
        expect(first.statuses, id).toEqual([]);
        expect(caster.slots![5]).toBe(1);
      }
    }
  });
  it('sets the chosen ally alight for one watch per cleric level', () => {
    const ally = friend(), caster = priest('light_divine');
    trial(caster, [ally]).cast('light_divine', ally.id);
    expect(ally.statuses).toMatchObject([{ id: 'lit', remaining: 17, clock: 'world-time' }]);
    expect(caster.statuses).toEqual([]);
  });
});

describe('positive energy', () => {
  const wound = (id: string) => ({ ...friend(), id, hp: 1 });
  const dead = (id: string) => ({ ...foe(id), traits: ['undead'] });
  it('touches only undead foes and heals living allies without a resistance check', () => {
    for (const id of ['cure_minor', 'cure', 'cure_moderate', 'cure_serious', 'cure_critical', 'heal']) {
      const caster = priest(id), patient = wound('patient'), target = dead('enemy');
      patient.statuses.push({ id: 'resistant_to_spells', amount: 80, remaining: 5 });
      const { cast, context } = trial(caster, [patient, target]);
      cast(id, patient.id);
      expect(patient.hp, id).toBeGreaterThan(1);
      expect(context.events.some(e => ['resist', 'attack', 'save'].includes(e.type)), id).toBeFalse();
      cast(id, target.id);
      expect(context.events.filter(e => e.type === 'attack' && e.touch), id).toHaveLength(1);
      expect(context.events.filter(e => e.type === 'save'), id).toMatchObject([
        { target: target.id, kind: 'will', difficulty: 16 + lookup(id).spell!.level },
      ]);
      expect(target.hp, id).toBeLessThan(300);
    }
  });
  it('offers a mass cure only with a wounded living ally or undead foe', () => {
    const id = 'cure_light_mass';
    const offered = (ally: Fighter, enemy: Fighter) => {
      const caster = priest(id);
      const b = new Battle({ id, combatants: [caster, ally, enemy], abilities: Content.abilities }, 'swamp', 80);
      expect(b.state.actor).toBe(caster.id);
      return b.legalCommands().some(c => c.ability === id);
    };
    expect(offered(friend(), foe())).toBeFalse();
    expect(offered(wound('friend'), foe())).toBeTrue();
    expect(offered(friend(), dead('enemy'))).toBeTrue();
  });
  it('shares one allowance across both sides before resistance and ignores constructs', () => {
    for (const id of ['cure_light_mass', 'cure_moderate_mass', 'cure_serious_mass', 'cure_critical_mass']) {
      const caster = priest(id), patient = wound('patient'), spare = wound('spare');
      const golem = { ...wound('golem'), traits: ['construct'] }, warded = dead('warded'), target = dead('target');
      warded.statuses.push({ id: 'resistant_to_spells', amount: 80, remaining: 5 });
      const { cast, context } = trial(caster, [golem, patient, warded, target, spare]);
      context.castingLevel = 3;
      context.fighters = [caster, golem, patient, warded, target, spare];
      cast(id);
      expect([golem.hp, spare.hp, warded.hp]).toEqual([1, 1, 300]);
      expect(patient.hp, id).toBeGreaterThan(1);
      expect(target.hp, id).toBeLessThan(300);
      expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ target: target.id }]);
      expect(context.events.filter(e => e.type === 'resist')).toMatchObject([{ target: warded.id }]);
      expect(context.events.some(e => e.type === 'attack')).toBeFalse();
      expect(caster.slots![lookup(id).spell!.level - 1]).toBe(1);
    }
  });
  it('separates cleansing from harm and protects the last hit point on a successful save', () => {
    const patient = wound('patient'), target = { ...dead('target'), hp: 15, wisdom: 90 };
    for (const f of [patient, target]) { afflict(f, 'blinded'); }
    const { cast, context } = trial(priest('mass_heal'), [patient, target]);
    context.castingLevel = 3;
    cast('mass_heal');
    expect([patient.hp, target.hp]).toEqual([31, 1]);
    expect(holds(patient)).toEqual([]);
    expect(holds(target)).toEqual(['blinded']);
    expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ success: true, difficulty: 25 }]);
  });
});

describe('the broader cleric book', () => {
  it('spends guidance on the first attack and virtue on the first wound', () => {
    const actor = { ...priest('virtue'), abilities: ['guidance', 'virtue'] }, ally = friend();
    const { cast, context } = trial(actor, [ally, foe()]);
    const before = Effects.modifiers(ally).toHit ?? 0;
    cast('guidance', ally.id);
    cast('virtue', ally.id);
    expect(Effects.modifiers(ally).toHit).toBe(before + 1);
    AbilityUse.hooks(ally, 'onAttackResolved', actor, context);
    expect(holds(ally)).not.toContain('guided_hand');
    Effects.damage(ally, { type: 'untyped', amount: 3 }, context);
    expect(ally.hp).toBe(298);
  });
  it('frees a subject now and wards against a second hold only under Freedom of Movement', () => {
    for (const id of ['remove_paralysis', 'freedom_of_movement']) {
      const ally = friend();
      afflict(ally, 'paralyzed', 'srd_slowed');
      const { cast, context } = trial(priest(id), [ally]);
      cast(id, ally.id);
      expect(holds(ally)).not.toContain('srd_slowed');
      expect(holds(ally)).not.toContain('paralyzed');
      Effects.condition({ kind: 'apply', status: 'paralyzed', target: 'enemy', duration: 2 }, ally, context);
      expect(holds(ally).includes('paralyzed')).toBe(id === 'remove_paralysis');
    }
  });
  it('neutralizes the active venom without restoring Constitution already lost', () => {
    const victim = foe();
    trial(priest('poison_divine'), [victim]).cast('poison_divine', victim.id);
    expect(holds(victim)).toContain('venom_sick');
    afflict(victim, 'centipede_venom', 'poisoned');
    victim.team = 'fighters';
    trial(priest('neutralize_poison'), [victim]).cast('neutralize_poison', victim.id);
    expect(holds(victim).sort()).toEqual(['venom_sick', 'venom_ward']);
    expect(Effects.immune(victim, 'poison')).toBeTrue();
  });
  it('drives a rank prone, lifts a companion into the air and strengthens the priest', () => {
    const foes = [foe('first'), foe('second')], ally = friend();
    const actor = { ...priest('air_walk'), abilities: ['air_walk', 'greater_command', 'righteous_might'] };
    const { cast } = trial(actor, [ally, ...foes]);
    cast('greater_command', 'first');
    for (const f of foes) { expect(f.statuses.find(s => s.id === 'prone')?.again?.difficulty).toBe(21); }
    expect(holds(ally)).not.toContain('prone');
    cast('air_walk', ally.id);
    expect(ally.statuses.find(s => s.id === 'flight')?.remaining).toBe(1700);
    const before = Effects.scores(actor);
    cast('righteous_might');
    expect(Effects.scores(actor).strength).toBe(before.strength + 4);
  });
  it('uses a separate ray die against undead and saves against death only after a touch', () => {
    const undead = { ...foe(), traits: ['undead'] };
    const ray = lookup('searing_light').effects[0]!;
    if (ray.kind !== 'damage') { throw new Error('ray'); }
    expect(SpellTargets.damage(ray, undead)).toMatchObject({ expression: 'roll(cappedLevel(10), 6)' });
    const light = trial(priest('searing_light'), [undead]);
    light.cast('searing_light', undead.id);
    expect(light.context.events.some(e => e.type === 'attack' && e.touch === 'ranged')).toBeTrue();
    const target = foe(), death = trial(priest('slay_living'), [target]);
    death.cast('slay_living', target.id);
    expect(target.hp).toBe(0);
    expect(death.context.events.some(e => e.type === 'attack' && e.touch === 'melee')).toBeTrue();
  });
  it('keeps the divine share of one Flame Strike through fire resistance', () => {
    const f = foe(), { cast, context } = trial(priest('flame_strike'), [f]);
    cast('flame_strike', f.id);
    expect(context.events.filter(e => e.type === 'save')).toHaveLength(1);
    expect(context.events.filter(e => e.type === 'damage')).toHaveLength(1);
    f.statuses.push({ id: 'fire_resistant', amount: 30, remaining: 5 });
    const e = lookup('flame_strike').effects[0]!;
    if (e.kind !== 'damage') { throw new Error('strike'); }
    expect(MechanicsText.effect(e)).toContain('half fire, half divine');
    const hit = { ...KindDefenses.blow(e, 20), bonus: 0 };
    expect(KindDefenses.through(f, hit, true).amount).toBe(10);
    expect(KindDefenses.through(f, { ...hit, divineHalf: undefined }, true).amount).toBe(0);
  });
  it('keeps divine damage out of fire absorption, including on an odd roll', () => {
    const f = foe(), { context } = trial(priest('flame_strike'), [f]);
    const ward = { id: 'protected_from_fire', remaining: 3, absorbs: { fire: 30 } };
    f.statuses.push(ward);
    const e = lookup('flame_strike').effects[0]!;
    if (e.kind !== 'damage') { throw new Error('strike'); }
    expect(Effects.damage(f, KindDefenses.blow(e, 21), context)).toBe(10);
    expect(ward.absorbs.fire).toBe(19);
    expect(context.events.filter(x => x.type === 'damage')).toHaveLength(1);
    expect(Effects.damage(f, { type: 'fire', amount: 20 }, context)).toBe(1);
    expect(holds(f)).not.toContain('protected_from_fire');
  });
  it('reflects the divine share back through a caster’s fire ward', () => {
    const caster = priest('flame_strike'), target = foe(), { context } = trial(caster, [target]);
    afflict(target, 'reflect');
    const ward = { id: 'protected_from_fire', remaining: 3, absorbs: { fire: 30 } };
    caster.statuses.push(ward);
    const before = caster.hp;
    expect(Effects.damage(target, { type: 'fire', amount: 20, divineHalf: true }, context)).toBe(10);
    expect(caster.hp).toBe(before - 5);
    expect(ward.absorbs.fire).toBe(25);
  });
  it('breaks hostile magic for both traditions without removing an unrelated wound', () => {
    for (const id of ['break_enchantment', 'break_enchantment_arcane']) {
      const ally = friend();
      afflict(ally, 'cursed', 'small_animal', 'poisoned');
      trial(id.endsWith('arcane') ? adept([id]) : priest(id), [ally]).cast(id, ally.id);
      expect(holds(ally)).toEqual(['poisoned']);
    }
  });
});
