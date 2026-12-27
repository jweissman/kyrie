import { CombatModel } from '../src/ui/combat-model';
import { HarmAhead } from '../src/harm-ahead';
import { Reckoned } from '../src/reckoned';
import { FightOptions } from '../src/fight-options';
import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { AbilityUse } from '../src/ability-use';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import { CreatureStore } from '../src/creature-store';
import { Images } from '../src/rules/images';
import { Expressions } from '../src/rules/expressions';
import { Effects } from '../src/effects';
import { FieldUse } from '../src/campaign/field-use';
import { ItemCatalog } from '../src/item-catalog';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { adept, content, foe, lookup, trial } from './support/spell-trial';

describe('arcane spells in the field and the press', () => {
  it('carries the last rounds of Dancing Lights out of a fight for one watch', () => {
    const mage = adept(['dancing_lights']);
    const store = new CreatureStore(ItemCatalog.canon, [mage, foe()].map(f => CombatProjection.creature(f)));
    const battle = Battle.encounter(store, [{ creatureId: 'mage', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'lamps' });
    battle.step(battle.legalCommands().find(c => c.ability === 'dancing_lights')!);
    const light = battle.state.combatants.find(f => f.id === 'mage')!.statuses.find(s => s.id === 'lit')!;
    expect(light.remaining).toBeLessThanOrEqual(10);
    expect(light.clock).toBeUndefined();
    battle.close();
    const lit = () => store.get('mage').state.conditions.some(s => s.id === 'lit');
    expect(lit()).toBe(true);
    FieldUse.advance(store, 1, []);
    expect(lit()).toBe(false);
    FieldUse.perform(store, ['mage'], { ability: 'dancing_lights', caster: 'mage', target: 'mage', seed: 'lamp' });
    expect(lit()).toBe(true);
    FieldUse.advance(store, 2, []);
    expect(lit()).toBe(false);
  });

  it('discharges a glyph on the first wound and strikes the victim of Disruption only on a hit', () => {
    const mage = adept(['disruption', 'glyph_of_warding']), man = foe(), dead = { ...foe('dead'), traits: ['undead'] };
    const { cast, context } = trial(mage, [man, dead]);
    cast('disruption');
    AbilityUse.hooks(mage, 'onAttack', mage, context);
    expect(mage.hp).toBe(200);
    for (const victim of [man, dead]) { AbilityUse.hooks(mage, 'onAttackHit', victim, context); }
    expect(context.events.flatMap(e => e.type === 'damage' ? [[e.target, e.damageType]] : []))
      .toEqual([['foe', 'true'], ['dead', 'true'], ['dead', 'radiant']]);
    const before = context.events.length;
    cast('glyph_of_warding');
    for (const enemy of [man, dead]) { AbilityUse.hooks(mage, 'onAttacked', enemy, context); }
    expect(mage.statuses.some(s => s.id === 'warding_glyph')).toBe(false);
    expect(context.events.slice(before).flatMap(e => e.type === 'save' ? [e.target] : [])).toEqual(['foe']);
  });

  it('fits one ally per level into Haste and keeps mass holds and Weird in the chosen rank', () => {
    const friend = (id: string) => ({ ...foe(id), team: 'fighters' as const });
    const a = friend('a'), b = friend('b'), c = friend('c'), mage = adept(['haste']);
    const { cast, context } = trial(mage, [a, b, c, foe()]);
    context.castingLevel = 2;
    cast('haste', 'c');
    expect([mage, a, b, c].map(f => f.statuses.some(s => s.id === 'srd_hastened')))
      .toEqual([false, true, false, true]);
    for (const spell of ['hold_person_mass', 'hold_monster_mass', 'weird']) {
      const first = foe(), rear = { ...foe('rear'), classId: 'mage' };
      const t = trial(adept([spell]), [first, rear, foe('near')]);
      t.cast(spell, 'foe');
      expect(t.context.events.filter(e => e.type === 'save' && e.target === 'rear')).toHaveLength(0);
      expect(t.context.events.some(e => e.type === 'save' && e.target === 'near')).toBe(true);
    }
  });

  it('catches friends in Confusion and Silence but spares the rear', () => {
    for (const id of ['confusion', 'silence']) {
      const ally = { ...foe('friend'), team: 'fighters' as const }, rear = { ...foe('rear'), classId: 'mage' };
      const { cast, context } = trial(adept([id]), [ally, foe(), rear]);
      cast(id, 'foe');
      expect(context.events.flatMap(e => e.type === 'save' ? [e.target] : [])).toEqual(['friend', 'foe']);
    }
  });

  it('infects one living target by touch and deals no burst damage', () => {
    const mage = { ...adept(['contagion']), strength: 80 }, man = foe(), dead = { ...foe('dead'), traits: ['undead'] };
    const { cast, context } = trial(mage, [dead, man, foe('other')]);
    expect(() => cast('contagion', 'dead')).toThrow('No eligible');
    cast('contagion', 'foe');
    expect(context.events.find(e => e.type === 'attack')).toMatchObject({ touch: 'melee', success: true });
    expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ target: 'foe', difficulty: 20 }]);
    expect(man.statuses[0]).toMatchObject({ id: 'disease', clock: 'until-removed' });
    expect(man.hp).toBe(300);
  });

  it('limits the enlargements to one size change and excludes the dead from Polymorph', () => {
    const mage = adept(['enlarge', 'enlarge_person', 'polymorph']);
    const dead = { ...foe('dead'), team: mage.team, traits: ['undead'] };
    const { cast } = trial(mage, [dead]);
    cast('enlarge');
    cast('enlarge_person');
    expect(mage.statuses.map(s => s.id)).toEqual(['grown_tall']);
    expect(() => cast('polymorph', 'dead')).toThrow('No eligible');
  });

  it('sees the true target among figments without burning away the fog', () => {
    const mage = adept(['true_sight']), enemy = foe();
    enemy.statuses.push({ id: 'mirror_images', images: 7, remaining: 6 }, { id: 'misted', remaining: 2 });
    const { cast, context } = trial(mage, [enemy]);
    expect(Images.share(mage, enemy)).toBe(1 / 8);
    cast('true_sight');
    expect(Images.share(mage, enemy)).toBe(1);
    expect(Images.intercepted(mage, enemy, context, false)).toBe(false);
    expect(Effects.modifiers(enemy).concealment).toBe(20);
    expect(Effects.modifiers(mage).ignoreConcealment).toBeFalsy();
    expect(FieldUse.safe('true_seeing_divine')).toBe(true);
  });

  it('reveals greater invisibility and makes Mass Mind Blank last six watches', () => {
    const mage = adept(['mass_mind_blank', 'revelation']), enemy = foe();
    enemy.statuses.push({ id: 'greater_invisible', remaining: 4 });
    const { cast } = trial(mage, [enemy]);
    cast('revelation');
    expect(Effects.modifiers(enemy).invisible).toBeFalsy();
    cast('mass_mind_blank');
    expect(mage.statuses[0]).toMatchObject({ id: 'mind_blank', clock: 'world-time', remaining: 6 });
  });

  it('offers Flare only once per dazzled foe and rolls a touch for each contact spell', () => {
    const mage = adept(['flare']), dazzled = foe(), fresh = foe('fresh');
    dazzled.statuses.push({ id: 'dazzled', remaining: 5 });
    const battle = new Battle({ id: 'flare', combatants: [mage, dazzled, fresh], abilities: Content.abilities }, 'flash');
    expect(battle.legalCommands().filter(c => c.ability === 'flare').map(c => c.target)).toEqual(['fresh']);
    for (const id of ['chill_blood', 'dissolving_touch', 'dismal_ray']) {
      const { context, cast } = trial(adept([id]), [foe()]);
      cast(id, 'foe');
      expect(context.events.find(e => e.type === 'attack')).toMatchObject({
        touch: id === 'dismal_ray' ? 'ranged' : 'melee' });
    }
  });

  it('keeps minotaurs out of Maze even when they stand beside a legal target', () => {
    const mage = adept(['maze']), bull = { ...foe('bull'), raceId: 'minotaur' };
    const b = new Battle({ id: 'maze', combatants: [mage, bull, foe()], abilities: Content.abilities }, 'bull');
    expect(b.legalCommands().filter(c => c.ability === 'maze').map(c => c.target)).toEqual(['foe']);
    expect(() => trial(mage, [bull]).cast('maze', 'bull')).toThrow('No eligible');
  });

});

describe('high arcane spells', () => {
  it('lets a bystander save against all four bursts of Meteor Swarm on every replay', () => {
    const run = () => {
      const mark = foe('mark'), other = { ...foe('other'), dexterity: 220, team: 'fighters' as const };
      const { cast, context } = trial(adept(['meteor_swarm']), [mark, other]);
      cast('meteor_swarm', mark.id);
      return context.events.filter(e => e.type === 'save' && e.target === other.id);
    };
    const saves = run();
    expect(saves).toEqual(run());
    expect(saves).toHaveLength(4);
    expect(saves.every(e => e.type === 'save' && e.kind === 'reflex' && e.difficulty === 25 && e.success)).toBe(true);
  });
  it('resolves each broad save on its own natural face for both characters and fixed creatures', () => {
    for (const f of [foe(), content.creature('rat/cellar', 'rat', 'goblins', 5)]) {
      const { context } = trial(adept([]), [f]);
      const dice = new Expressions('faces');
      context.expressions = dice;
      for (const kind of ['fortitude', 'reflex', 'will']) {
        for (const face of [1, 2, 3, 4, 5, 6, 19, 20]) {
          dice.number = () => face;
          expect(Effects.save(f, kind, face < 19 ? -100 : 100, context)).toBe(face !== 1 && face !== 19);
        }
      }
      expect(f.saved).toBeUndefined();
    }
  });
  it('checks immunity before rolling and keeps the local death save limit', () => {
    const target = foe(), { context } = trial(adept([]), [target]);
    target.equipment = { ...target.equipment, modifiers: { immune: ['will'] } };
    expect(Effects.save(target, 'will', 99, context)).toBe(true);
    expect(context.events.at(-1)).toMatchObject({ type: 'save', immune: true, rolled: 0 });
    context.expressions = new Expressions('death');
    context.expressions.number = () => 20;
    expect([1, 2, 3, 4].map(() => Effects.save(target, 'death', 1, context))).toEqual([true, true, true, false]);
    expect(context.events.at(-1)).toMatchObject({ type: 'save', kind: 'death', limit: true });
  });
  it('distinguishes the two aims in one rank before paying for Meteor Swarm', () => {
    const mage = adept(['meteor_swarm']), one = foe('one'), two = foe('two');
    const fight = new Battle({ id: 'aim', combatants: [mage, one, two], abilities: Content.abilities }, 'aim');
    const spell = CombatModel.build(fight).abilities.find(a => a.id === 'meteor_swarm')!;
    expect(spell.targets.map(t => t.id).sort()).toEqual(['one', 'two']);
    expect(new Set(spell.targets.map(t => t.name)).size).toBe(2);
    expect(spell.targets.map(t => t.harm)).toEqual([[12, 192], [12, 192]]);
    const events = fight.step(fight.legalCommands().find(c => c.ability === 'meteor_swarm' && c.target === 'two')!);
    expect(events.flatMap(e => e.type === 'attack' ? [e.target] : [])).toEqual(['two', 'two', 'two', 'two']);
  });
  it('bursts four times at the chosen foe and allows a save only against a missed shot or collateral fire', () => {
    const outcomes = new Set<boolean>();
    for (const dexterity of [1, 220]) {
      const mage = adept(['meteor_swarm']), mark = { ...foe(), dexterity };
      const friend = { ...foe('friend'), team: 'fighters' as const }, rear = { ...foe('other'), classId: 'mage' };
      expect(HarmAhead.of(lookup('meteor_swarm'), new Reckoned(mage), mark)).toEqual([12, 192]);
      const { cast, context } = trial(mage, [mark, friend, rear]);
      cast('meteor_swarm', mark.id);
      const hits = context.events.flatMap(e => e.type === 'attack' && e.touch === 'ranged'
        && e.target === mark.id ? [e.success] : []);
      expect(hits).toHaveLength(4);
      hits.forEach(hit => outcomes.add(hit));
      for (const f of [mark, friend]) {
        const saves = context.events.filter(e => e.type === 'save' && e.target === f.id && e.difficulty === 25);
        expect(saves).toHaveLength(f === mark ? hits.filter(hit => !hit).length : 4);
        const harm = context.events.flatMap(e => e.type === 'damage' && e.target === f.id ? [e.damageType] : []);
        expect(harm.filter(t => t === 'fire')).toHaveLength(4);
        expect(harm.filter(t => t === 'bludgeoning')).toHaveLength(f === mark ? hits.filter(Boolean).length : 0);
      }
      expect([mage.hp, rear.hp, mage.slots![8]]).toEqual([200, 300, 1]);
    }
    expect(outcomes.size).toBe(2);
  });

  it('keeps the remaining explosions in the original rank when the first impact kills its last defender', () => {
    const mage = adept(['meteor_swarm']), mark = { ...foe(), hp: 1 };
    const friend = { ...foe('friend'), team: 'fighters' as const }, rear = { ...foe('other'), classId: 'mage' };
    const { cast, context } = trial(mage, [mark, friend, rear]);
    cast('meteor_swarm', mark.id);
    expect([mark.hp, rear.hp]).toEqual([0, 300]);
    expect(context.events.filter(e => e.type === 'save' && e.target === friend.id)).toHaveLength(4);
  });

  it('hands a living beast to the caster until domination lifts and lets Will prevent the change', () => {
    for (const wisdom of [1, 100]) {
      const mage = adept(['dominate_monster']), beast = { ...content.creature('wolf', 'beast', 'goblins'), wisdom };
      const { cast, context } = trial(mage, [beast]);
      expect(FightOptions.control(beast)).toBe(false);
      cast('dominate_monster', beast.id);
      expect(FightOptions.control(beast)).toBe(wisdom === 1);
      if (wisdom === 1) {
        expect(beast.statuses.find(s => s.id === 'dominated')?.remaining).toBe(17 * 14400);
        Effects.apply({ kind: 'remove', target: 'enemy', status: 'dominated' }, beast, 0, context);
        expect(FightOptions.control(beast)).toBe(false);
      }
    }
  });

  it('keeps the warning of Foresight for one watch per caster level', () => {
    const mage = adept(['foresight']);
    trial(mage, [foe()]).cast('foresight');
    const store = new CreatureStore(ItemCatalog.canon, [CombatProjection.creature(mage)]);
    const bonuses = () => {
      const f = CombatProjection.fighter(ItemCatalog.canon, store.get('mage'), 'fighters');
      const m = Effects.modifiers(f);
      return [m.ac ?? 0, Effects.saveModifier(f, 'reflex'), m.initiative ?? 0];
    };
    const warned = bonuses();
    for (let watch = 1; watch < 17; watch++) { FieldUse.advance(store, watch, []); }
    expect(bonuses()).toEqual(warned);
    FieldUse.advance(store, 17, []);
    expect(bonuses()).toEqual(warned.map((n, i) => n + (i ? -2 : 2)));
  });

  it('blinds low Hit Dice creatures in the spray before resolving a ray for each victim', () => {
    const low = foe(), high = { ...foe('high'), level: 9 };
    const { cast, context } = trial(adept(['prismatic_spray']), [low, high]);
    cast('prismatic_spray', 'foe');
    expect(context.events.flatMap(e => e.type === 'status' && e.detail === 'blinded' ? [e.target] : []))
      .toEqual(['foe']);
    expect(context.events.flatMap(e => e.type === 'save' && e.difficulty === 23 ? [e.target] : []))
      .toEqual(['foe', 'high']);
  });

  it('uses source DCs and target counts at the appropriate spell levels', () => {
    for (const id of ['insanity', 'symbol_of_insanity', 'flare', 'contagion']) {
      expect(SpellFidelity.row(id, SpellFidelity.map[id]!).dc.verdict).toBe('exact');
    }
    for (const id of ['haste', 'hold_person_mass', 'hold_monster_mass', 'weird', 'confusion', 'foresight']) {
      expect(SpellFidelity.row(id, SpellFidelity.map[id]!).target.verdict).toBe('exact');
    }
    expect(lookup('obscuring_mist').effects[0]).toMatchObject({ status: 'misted' });
    expect(Effects.status('misted').modifiers.concealment).toBe(20);
  });
});
