import { describe, expect, it } from 'bun:test';
import { CombatModel } from '../src/ui/combat-model';
import { StrikeMagic } from '../src/rules/strike-magic';
import { SpellResistance } from '../src/rules/spell-resistance';
import { CombatChecks } from '../src/rules/combat-checks';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { HarmAhead } from '../src/harm-ahead';
import { Reckoned } from '../src/reckoned';
import { Canon } from '../src/canon/canon';
import snapshot from '../data/sources/orsino/registry.json';
import { AbilityUse } from '../src/ability-use';
import { Creation } from '../src/rules/creation';
import { Effects } from '../src/effects';
import { SpellTargets } from '../src/rules/spell-targets';
import { HitDicePool } from '../src/rules/hit-dice-pool';
import type { Fighter } from '../src/model';
import { adept, content, foe, lookup, trial } from './support/spell-trial';

const names = (f: Fighter) => f.statuses.map(s => s.id);
const target = (level: number, id = 'victim'): Fighter => ({ ...foe(id), level, alignment: 'neutral' });
const priest = (id: string) => ({ ...adept([id]), classId: 'cleric', wisdom: 22 });

describe('high magic of the two spellbooks', () => {
  it('breaks Mass Invisibility for the offensive caster alone', () => {
    const mage = adept(['mass_invisibility', 'magic_missile']), ally = { ...foe('ally'), team: mage.team };
    const enemy = foe(), { cast } = trial(mage, [ally, enemy]);
    cast('mass_invisibility');
    for (const f of [ally, mage]) {
      expect(f.statuses).toContainEqual(expect.objectContaining({ id: 'invisible', remaining: 170 }));
    }
    expect(Effects.modifiers(enemy).invisible).toBeFalsy();
    cast('magic_missile', enemy.id);
    expect(Effects.modifiers(mage).invisible).toBeFalsy();
    expect(Effects.modifiers(ally).invisible).toBe(true);
  });
  it('keeps the strongest alternative damage for an ooze even when its bestiary type is aberration', () => {
    const mage = adept(['sunburst_arcane']), ooze = content.creature('ooze', 'ooze', 'goblins');
    const sun = lookup('sunburst_arcane').effects[0]!;
    if (sun.kind !== 'damage') { throw new Error('Missing sunlight'); }
    expect(new Reckoned(mage).highest(SpellTargets.damage(sun, ooze))).toBe(102);
    expect(new Reckoned(mage).highest(SpellTargets.damage(sun, foe()))).toBe(36);
  });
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
  it('blocks spells by their mental effect even without a save, while leaving other targets exposed', () => {
    for (const ward of ['mind_blank', 'mind_blank_divine']) {
      const bearer = { ...foe(), hp: 45 }, other = { ...foe('other'), hp: 45 };
      const guardian = { ...adept([ward]), team: bearer.team, id: 'guard' };
      trial(guardian, [bearer]).cast(ward, bearer.id);
      expect(bearer.statuses[0]).toMatchObject({ id: 'mind_blank', remaining: 144, clock: 'world-time' });
      for (const spell of ['power_word_kill', 'dominate_monster', 'insanity', 'scintillating_pattern']) {
        const { cast, context } = trial(adept([spell]), [bearer, other]);
        cast(spell, bearer.id);
        expect(context.events).toContainEqual(expect.objectContaining({ type: 'intercept', actor: bearer.id }));
        expect(context.events.some(e => e.type === 'save' && e.target === bearer.id)).toBe(false);
        expect(names(bearer)).toEqual(['mind_blank']);
        expect(bearer.hp).toBe(45);
      }
      expect(names(other)).toContain('pattern_unconscious');
      trial(adept(['magic_missile']), [bearer]).cast('magic_missile', bearer.id);
      expect(bearer.hp).toBeLessThan(45);
    }
  });
  it('leaves insanity until a restoration even when the original magic is dispelled', () => {
    for (const id of ['insanity', 'symbol_of_insanity', 'symbol_of_insanity_divine']) {
      const victim = foe(), mage = adept([id]);
      trial(mage, [victim]).cast(id, victim.id);
      expect(victim.statuses[0]).toMatchObject({ id: 'insane', clock: 'until-removed' });
      trial(adept(['greater_dispel_magic']), [victim]).cast('greater_dispel_magic', victim.id);
      expect(names(victim)).toContain('insane');
      victim.team = 'fighters';
      trial(priest('major_restoration'), [victim]).cast('major_restoration', victim.id);
      expect(names(victim)).toEqual([]);
    }
  });
  it('banishes only timed summons in the chosen rank, counting even a creature that saves', () => {
    for (const id of ['banishment', 'banishment_divine']) {
      const mage = id.endsWith('divine') ? priest(id) : adept([id]);
      const called = (name: string, level: number) => ({ ...target(level, name), summoner: 'master', summonedRounds: 3 });
      const first = { ...called('first', 12), wisdom: 100 }, weak = called('weak', 5), large = called('large', 10);
      const master = foe('master'), kin = { ...foe('kin'), summoner: master.id };
      const rear = { ...called('rear', 1), classId: 'mage' };
      const { context, cast } = trial(mage, [first, large, master, weak, kin, rear]);
      context.castingLevel = 13;
      expect(() => cast(id, master.id)).toThrow('No eligible ability target');
      cast(id, first.id);
      expect(context.fighters.map(f => f.id)).toEqual(['mage', 'first', 'large', 'master', 'kin', 'rear']);
      expect(context.events.flatMap(e => e.type === 'save' ? [[e.target, e.difficulty]] : []))
        .toEqual([['first', id === 'banishment' ? 23 : 22], ['weak', id === 'banishment' ? 23 : 22]]);
      expect(context.events.filter(e => e.type === 'dismiss')).toMatchObject([{ target: 'weak' }]);
      expect(weak.hp).toBe(300);
      expect(mage.slots![id === 'banishment' ? 6 : 5]).toBe(1);
    }
  });
  it('spends one Moment of Prescience on the next attack, including a miss', () => {
    expect(Creation.spellbook('arcane', 8, 'divination')).toContain('moment_of_prescience');
    const mage = adept(['moment_of_prescience', 'polar_ray']), enemy = { ...foe(), dexterity: 300 };
    const before = Effects.modifiers(mage).toHit ?? 0;
    const { cast, context } = trial(mage, [enemy]);
    cast('moment_of_prescience');
    expect(Effects.modifiers(mage).toHit).toBe(before + 17);
    expect(mage.statuses.find(s => s.id === 'prescient_aim')).toMatchObject({ clock: 'world-time', remaining: 102 });
    context.castingLevel = 30;
    cast('moment_of_prescience');
    expect(Effects.modifiers(mage).toHit).toBe(before + 25);
    cast('polar_ray', enemy.id);
    expect(context.events).toContainEqual(expect.objectContaining({ type: 'attack', success: false }));
    expect(Effects.modifiers(mage).toHit ?? 0).toBe(before);
  });
  it('shares the pattern across bands, spends no dice on the blind and rolls each recovery separately', () => {
    const id = 'scintillating_pattern', mage = adept([id]);
    expect(Creation.spellbook('arcane', 8, 'illusion')).toContain(id);
    const low = target(6, 'low'), middle = target(7, 'middle'), beyond = target(8, 'beyond');
    const blind = target(1, 'blind'), dead = { ...target(4, 'dead'), traits: ['undead'] };
    blind.statuses.push({ id: 'blinded', remaining: 8 });
    const { cast, context } = trial(mage, [beyond, middle, dead, blind, low]);
    context.lapse = AbilityUse.lapse;
    cast(id, beyond.id);
    expect([beyond, middle, dead, blind, low].map(names)).toEqual([[], ['pattern_stunned'], [],
      ['blinded'], ['pattern_unconscious']]);
    expect(context.events.some(e => e.type === 'save')).toBe(false);
    for (const next of ['pattern_stunned', 'confused']) {
      const held = low.statuses[0]!;
      expect(held.remaining).toBeGreaterThanOrEqual(1);
      expect(held.remaining).toBeLessThanOrEqual(4);
      held.remaining = 0;
      Effects.expire(low, () => true, context);
      expect(names(low)).toEqual([next]);
    }
  });
  it('starts a thirteen-die target confused and caps the entire pattern at twenty dice', () => {
    const id = 'scintillating_pattern', mage = adept([id]);
    for (const level of [13, 20, 21]) {
      const victim = target(level);
      const { cast, context } = trial(mage, [victim]);
      context.castingLevel = 25;
      expect(HitDicePool.aims(lookup(id), mage, [victim], context.fighters)).toHaveLength(level <= 17 ? 1 : 0);
      cast(id, victim.id);
      expect(names(victim)).toEqual(level === 21 ? [] : ['confused']);
    }
  });
});

describe('damage and defences of the two spellbooks', () => {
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
  it('offers the ray to an undead ally at full health and spends its temporary hit points before health', () => {
    for (const id of ['energy_drain_spell', 'energy_drain_divine']) {
      const mage = id === 'energy_drain_spell' ? adept([id]) : priest(id);
      const friend = { ...foe('ally'), traits: ['undead'], team: mage.team };
      const foe1 = foe(), dead = { ...foe('dead'), traits: ['undead'] };
      const all = [friend, dead, foe1];
      const battle = new Battle({ id, combatants: [mage, ...all], abilities: Content.abilities }, 'ray');
      expect(battle.legalCommands().filter(c => c.ability === id).map(c => c.target).sort()).toEqual(['ally', 'foe']);
      const { cast, context } = trial(mage, all);
      cast(id, friend.id);
      const ward = friend.statuses.find(s => s.id === 'negative_vigour')!;
      expect(ward).toMatchObject({ clock: 'world-time', remaining: 6 });
      const hp = ward.tempHp!;
      expect(hp % 5).toBe(0);
      expect(hp).toBeGreaterThanOrEqual(10);
      expect(hp).toBeLessThanOrEqual(40);
      Effects.damage(friend, { type: 'true', amount: hp + 2 }, context);
      expect([friend.hp, friend.level, mage.slots![8]]).toEqual([298, 1, 1]);
    }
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
  it('waives the Endurance save for allies and spends one slot even when a foe saves', () => {
    for (const id of ['bears_endurance', 'bears_endurance_arcane']) {
      for (const recipient of ['ally', 'resists', 'fails']) {
        const caster = id === 'bears_endurance' ? priest(id) : adept([id]);
        const friend = recipient === 'ally', resists = recipient === 'resists';
        const subject = foe('subject', resists || friend ? 80 : 1);
        if (friend) { subject.team = caster.team; }
        const before = Effects.scores(subject).constitution;
        const { cast, context } = trial(caster, [subject]);
        cast(id, subject.id);
        const saves = context.events.filter(e => e.type === 'save');
        expect(saves).toEqual(friend ? [] : [expect.objectContaining({
          target: subject.id, kind: 'will', difficulty: 18, success: resists })]);
        expect(Effects.scores(subject).constitution).toBe(before + (resists ? 0 : 4));
        expect(caster.slots).toEqual([2, 1, 2, 2, 2, 2, 2, 2, 2]);
      }
    }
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

describe('calling and wishes', () => {
  const battle = (actor: Fighter) => new Battle({ id: 'petition', combatants: [actor, foe()],
    abilities: Content.abilities }, 'oath');
  const ready = (id: string, xp: number) => ({ ...id.endsWith('_divine') ? priest(id) : adept([id]),
    experience: 293500 + xp });
  it('calls a chosen kind through the same Gate for one slot and 1000 spare XP', () => {
    for (const id of ['planar_gate', 'planar_gate_divine']) {
      const call = id + '__archons';
      expect(battle(ready(id, 999)).legalCommands().some(c => c.ability === call)).toBe(false);
      const b = battle(ready(id, 1000));
      const row = CombatModel.build(b).abilities.find(a => a.id === call);
      expect(row).toMatchObject({ price: '9th-level slot + 1000 XP', spell: { ready: 1 } });
      const choices = b.legalCommands();
      expect(choices.some(c => c.ability === id)).toBe(false);
      expect(choices.some(c => c.ability === id + '__solar')).toBe(true);
      const three = id + '__three_archons';
      expect(choices.some(c => c.ability === three)).toBe(false);
      const veteran = { ...ready(id, 1000), experience: 346000, level: 18 };
      expect(battle(veteran).legalCommands().some(c => c.ability === three)).toBe(true);
      b.step(choices.find(c => c.ability === call)!);
      const mage = b.state.combatants.find(f => f.id === 'mage')!;
      expect(mage.experience).toBe(293500);
      expect(mage.slots![8]).toBe(1);
      expect(mage.cooldowns[id]).toBeGreaterThan(0);
      expect(b.state.combatants.filter(f => f.summoner === mage.id).map(f => [f.raceId, f.level, f.team]))
        .toEqual([['archon', 6, mage.team], ['archon', 6, mage.team]]);
      const actor = ready(id, 1000), { cast, context } = trial(actor, [foe()]);
      cast(id + '__solar');
      expect(context.fighters.at(-1)).toMatchObject({ raceId: 'solar', level: 22, summonedRounds: 17 });
    }
  });
  it('answers an ordinary Miracle with a cure or a borrowed spell for one ninth-level slot', () => {
    expect(Creation.spellbook('divine', 9, 'magic')).toContain('miracle');
    const cleric = priest('miracle'), ally = { ...foe('friend'), team: cleric.team };
    const { cast, context } = trial(cleric, [ally]);
    for (const status of ['broken_mind', 'insane', 'cursed']) {
      Effects.apply({ kind: 'apply', target: 'ally', status, duration: 3 }, ally, 0, context);
    }
    expect(names(ally)).toContain('insane');
    expect(names(ally)).toContain('broken_mind');
    cast('miracle', ally.id);
    expect(names(ally)).toEqual(['cursed']);
    expect(cleric.slots![8]).toBe(1);
    const b = battle({ ...priest('miracle'), intelligence: 10, experience: 293500 });
    const choices = b.legalCommands(), ids = choices.map(c => c.ability);
    expect(ids).toContain('miracle__finger_of_death');
    expect(ids).not.toContain('miracle__horrid_wilting');
    const events = b.step(choices.find(c => c.ability === 'miracle__inflict_critical_wounds_mass')!);
    expect(events).toContainEqual(expect.objectContaining({ type: 'save', difficulty: 25 }));
    const spent = b.state.combatants.find(f => f.id === cleric.id)!;
    expect(spent.experience).toBe(293500);
    expect(spent.slots!.slice(7)).toEqual([2, 1]);
    expect(spent.abilities).not.toContain('inflict_critical_wounds_mass');
  });
  it('carries the damage and targeting of borrowed spells through both wishes', () => {
    for (const [id, spell, price, dc] of [['limited_wish', 'chain_lightning', 300, 23],
      ['wish', 'horrid_wilting', 5000, 25]] as const) {
      const mage = ready(id, price), first = foe(), second = foe('second');
      const { cast, context } = trial(mage, [first, second]);
      cast(id + '__' + spell, first.id);
      expect(context.events.flatMap(e => e.type === 'save' ? [e.difficulty] : [])).toEqual([dc, dc]);
      expect(first.hp).toBeLessThan(300);
      expect(second.hp).toBeLessThan(300);
      expect(mage.experience).toBe(293500);
    }
  });
  it('duplicates a spell without learning it and pays the wish price and save DC', () => {
    for (const [id, level, price] of [['limited_wish', 7, 300], ['wish', 9, 5000]] as const) {
      const copy = id + '__cone_of_cold', mage = ready(id, price);
      expect(Creation.spellbook('arcane', level, 'illusion')).toContain(id);
      expect(battle(ready(id, price - 1)).legalCommands().some(c => c.ability.startsWith(id))).toBe(false);
      const b = battle(mage);
      const cmds = b.legalCommands();
      expect(cmds.some(c => c.ability === id + '__heal')).toBe(level === 9);
      const events = b.step(cmds.find(c => c.ability === copy)!);
      expect(events).toContainEqual(expect.objectContaining({ type: 'save', difficulty: level + 16 }));
      const spent = b.state.combatants.find(f => f.id === mage.id)!;
      expect(spent.experience).toBe(293500);
      expect(spent.abilities).not.toContain('cone_of_cold');
      expect(spent.slots![level - 1]).toBe(1);
      expect(spent.slots![4]).toBe(2);
      expect(() => trial(adept([]), [foe()]).cast(copy, 'foe')).toThrow();
    }
  });
});

describe('triggered symbols', () => {
  it('counts current hit points, skips bodies too large and catches friends in the burst', () => {
    for (const symbol of ['symbol_of_death', 'symbol_of_stunning']) {
      for (const id of [symbol, symbol + '_divine']) {
        const actor = id === symbol ? adept([id]) : priest(id);
        const first = { ...foe('first'), hp: 100 }, large = { ...foe('large'), hp: 51 };
        const friend = { ...foe('friend'), hp: 50, team: actor.team }, last = { ...foe('last'), hp: 1 };
        const { cast, context } = trial(actor, [large, first, friend, last]);
        cast(id, first.id);
        expect(context.events.flatMap(e => e.type === 'save' ? [e.target] : [])).toEqual(['first', 'friend']);
        if (symbol === 'symbol_of_death') { expect(first.hp).toBe(0); }
        else {
          expect(first.statuses[0]).toMatchObject({ id: 'stun' });
          expect(first.statuses[0]!.remaining).toBeGreaterThanOrEqual(1);
          expect(first.statuses[0]!.remaining).toBeLessThanOrEqual(6);
        }
      }
    }
  });
  it('deals lasting Strength damage without a hit point limit until restored', () => {
    for (const id of ['symbol_of_weakness', 'symbol_of_weakness_divine']) {
      const f = { ...foe(), strength: 30 };
      trial(id.endsWith('_divine') ? priest(id) : adept([id]), [f]).cast(id, f.id);
      expect(f.statuses[0]).toMatchObject({ id: 'symbol_weakness', clock: 'until-removed' });
      expect(Effects.scores(f).strength).toBeGreaterThanOrEqual(12);
      expect(Effects.scores(f).strength).toBeLessThanOrEqual(27);
      f.team = 'fighters';
      trial(priest('restoration'), [f]).cast('restoration', f.id);
      expect(Effects.scores(f).strength).toBe(30);
    }
  });
});

describe('the two sides of the veil', () => {
  it('separates attacks, lets force reach a visible traveller and offers a return', () => {
    for (const id of ['ethereal_jaunt', 'ethereal_jaunt_divine']) {
      const mage = id.endsWith('_divine') ? priest(id) : adept([id]);
      const victim = foe(), ally = { ...foe('ally'), team: mage.team };
      trial(mage, [victim]).cast(id);
      expect(mage.statuses[0]).toMatchObject({ id: 'ethereal', remaining: 17 });
      const b = new Battle({ id: 'crossing', combatants: [mage, victim], abilities: Content.abilities }, 'veil');
      expect(b.legalCommands().map(c => c.ability)).toContain('return_to_matter');
      expect(b.legalCommands().map(c => c.ability)).not.toContain('melee');
      const archer = { ...adept(['magic_missile', 'see_invisibility']), team: victim.team, id: 'foe2' };
      const { cast } = trial(archer, [mage, ally]);
      expect(() => cast('magic_missile', mage.id)).toThrow('No eligible');
      cast('see_invisibility', archer.id);
      cast('magic_missile', mage.id);
      expect(mage.hp).toBeLessThan(200);
      const hp = mage.hp;
      trial(archer, [mage, ally]).cast('fireball', ally.id);
      expect(mage.hp).toBe(hp);
      trial(mage, [victim]).cast('return_to_matter');
      expect(names(mage)).not.toContain('ethereal');
    }
  });
  it('takes the caster and one willing companion per three levels, beginning with the chosen companion', () => {
    for (const id of ['etherealness', 'etherealness_divine']) {
      const mage = id.endsWith('_divine') ? priest(id) : adept([id]);
      const party = Array.from({ length: 6 }, (_, i) => ({ ...foe('ally' + i), team: mage.team }));
      const enemy = foe();
      trial(mage, [...party, enemy]).cast(id, 'ally5');
      expect(party.filter(f => names(f).includes('ethereal')).map(f => f.id))
        .toEqual(['ally0', 'ally1', 'ally2', 'ally3', 'ally5']);
      expect(mage.statuses[0]).toMatchObject({ id: 'ethereal', remaining: 170 });
      expect(names(enemy)).toEqual([]);
    }
  });
});

describe('upper cleric prayers', () => {
  it('answers the opposed alignment on a melee hit and shares one defensive bonus', () => {
    for (const [id, alignment, result] of [['holy_aura', 'neutral evil', 'blinded'],
      ['unholy_aura', 'neutral good', 'symbol_weakness'], ['shield_of_law', 'chaotic neutral', 'srd_slowed'],
      ['cloak_of_chaos', 'lawful neutral', 'confused']] as const) {
      const caster = priest(id), enemy = { ...foe(), alignment }, friend = { ...foe('friend'), team: caster.team };
      const { cast, context } = trial(caster, [friend, enemy]);
      cast(id, caster.id);
      for (const f of [caster, friend]) {
        expect(Effects.modifiers(f)).toMatchObject({ ac: -4, saveVersusAll: 4 });
        expect(Effects.immune(f, 'charm')).toBeTrue();
        expect(SpellResistance.of(f, enemy)).toBe(25);
        expect(SpellResistance.of(f, target(5))).toBe(0);
      }
      StrikeMagic.answer(friend, enemy, context);
      expect(names(enemy)).toContain(result);
      expect(context.events).toContainEqual(expect.objectContaining({ type: 'save', difficulty: 24 }));
      if (id === 'unholy_aura') { expect(enemy.statuses[0]!.amount).toBeGreaterThan(0); }
      const other = target(5);
      StrikeMagic.answer(friend, other, context);
      expect(other.statuses).toHaveLength(0);
    }
  });
  it('sustains ten storm rounds for a single slot, with six distinct lightning targets', () => {
    const id = 'storm_of_vengeance', caster = priest(id);
    caster.ready![8] = [id]; caster.slots![8] = 1;
    const victims = Array.from({ length: 8 }, (_, i) => foe('foe' + i));
    const { cast, context } = trial(caster, victims);
    const next = () => cast(id, victims[0]!.id);
    next();
    const saves = context.events.filter(e => e.type === 'save');
    expect(saves).toHaveLength(8);
    for (const f of victims) {
      expect(names(f).includes('deafened')).toBe(!saves.find(e => e.target === f.id)!.success);
      expect(f.hp).toBe(300);
    }
    next();
    expect(victims.every(f => f.hp < 300 && f.hp >= 294)).toBeTrue();
    next();
    expect(victims.filter(f => f.hp < 294)).toHaveLength(6);
    const hp = victims.map(f => f.hp);
    next();
    expect(victims.every((f, i) => hp[i]! - f.hp >= 5)).toBeTrue();
    for (let i = 5; i <= 10; i++) { next(); }
    expect(Effects.modifiers(victims[0]!)).toMatchObject({ noMissiles: true, concealment: 20 });
    expect(CombatChecks.casting(victims[0]!, lookup('fireball'), context)?.difficulty).toBe(28);
    expect(caster.channel).toBeUndefined();
    expect(next).toThrow('No ready slot');
  });
});
