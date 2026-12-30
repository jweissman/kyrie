import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { AttackRoutine } from '../src/attack-routine';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { HarmAhead } from '../src/harm-ahead';
import { Reckoned } from '../src/reckoned';
import { CombatModel } from '../src/ui/combat-model';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { SpellTargets } from '../src/rules/spell-targets';
import { adept, content, foe, lookup, trial } from './support/spell-trial';

describe('spells cast on a group', () => {
  it('slows the chosen foe first and cuts a full attack to one strike until Haste cancels it', () => {
    const mage = { ...adept(['slow']), intelligence: 60 }, one = foe('one'), two = foe('two'), rear = { ...foe('rear'), classId: 'mage' };
    const owl = { ...content.creature('owlbear/fell', 'owl', 'goblins', 5), wisdom: 1 };
    const { context, cast } = trial(mage, [rear, one, two, owl]);
    owl.equipment.body = { ...owl.equipment.body, actions: 2 };
    expect(Battle.actionsOf(owl)).toBe(2);
    context.castingLevel = 2;
    expect(AttackRoutine.armed(owl, 'melee').length).toBeGreaterThan(1);
    const bonus = Effects.modifiers(one).toHit ?? 0;
    cast('slow', 'owl');
    expect([rear, one, two, owl].map(f => f.statuses.some(s => s.id === 'srd_slowed')))
      .toEqual([false, true, false, true]);
    expect(one.statuses[0]?.remaining).toBe(2);
    expect(Effects.modifiers(one)).toMatchObject({ toHit: bonus - 1, ac: 1, saves: { reflex: -1 } });
    expect(AttackRoutine.armed(owl, 'melee')).toHaveLength(1);
    expect(Battle.actionsOf(owl)).toBe(1);
    let blows = 0;
    AttackRoutine.strike(owl, 'melee', { events: [] }, () => { blows++; return false; });
    expect(blows).toBe(1);
    const friend = { ...adept(['haste']), team: owl.team };
    trial(friend, [owl]).cast('haste', 'owl');
    expect(owl.statuses).toHaveLength(0);
    trial(friend, [owl]).cast('haste', 'owl');
    expect(owl.statuses[0]?.id).toBe('srd_hastened');
    cast('slow', 'owl');
    expect(owl.statuses).toHaveLength(0);
    expect(AttackRoutine.armed(owl, 'melee').length).toBeGreaterThan(1);
  });

  it('fits undead into twice the caster level in Hit Dice and rejects an oversized first choice', () => {
    const mage = adept(['control_undead'], 13);
    const dead = (id: string, level: number) => ({ ...foe(id), traits: ['undead'], level });
    const giant = dead('giant', 27), a = dead('a', 4), b = dead('b', 2), c = dead('c', 4), living = foe();
    const foes = [giant, living, a, b, c];
    const battle = new Battle({ id: 'tomb', combatants: [mage, ...foes], abilities: Content.abilities }, 'tomb', 200);
    expect(battle.legalCommands().filter(cmd => cmd.ability === 'control_undead').map(cmd => cmd.target).sort())
      .toEqual(['a', 'b', 'c']);
    const screen = CombatModel.build(battle);
    const row = screen.abilities.find(a => a.id === 'control_undead')!.targets.find(t => t.id === 'c')!;
    expect(row.name.split(', ')).toHaveLength(3);
    const { context, cast } = trial(mage, foes);
    context.castingLevel = 3;
    expect(() => cast('control_undead', 'giant')).toThrow('No eligible');
    cast('control_undead', 'c');
    expect(foes.map(f => f.statuses.find(s => s.id === 'charmed')?.remaining ?? 0)).toEqual([0, 0, 0, 30, 30]);
  });

  it('allows Mass Charm to reach a single creature over budget but no companions', () => {
    const mage = adept(['mass_charm']), large = { ...foe('large'), level: 5 }, other = foe();
    const { context, cast } = trial(mage, [other, large]);
    context.castingLevel = 2;
    cast('mass_charm', 'large');
    expect(large.statuses[0]).toMatchObject({ id: 'charmed', remaining: 28800 });
    expect(other.statuses).toHaveLength(0);
  });

  it('counts living listeners in the burst including allies and passes over the deaf', () => {
    const mage = adept(['wail_of_the_banshee']), friend = { ...foe('friend'), team: mage.team };
    const deaf = foe('deaf'), dead = { ...foe('dead'), traits: ['undead'] };
    deaf.statuses.push({ id: 'deafened', remaining: 2 });
    const { context, cast } = trial(mage, [deaf, dead, friend, foe('first'), foe('second')]);
    context.castingLevel = 2;
    cast('wail_of_the_banshee', 'deaf');
    expect(context.events.flatMap(e => e.type === 'save' ? [[e.target, e.difficulty]] : []))
      .toEqual([['friend', 25], ['first', 25]]);
  });

  it('wilts every living foe and forecasts larger dice for plants and water elementals', () => {
    const mage = adept(['horrid_wilting'], 21), man = foe(), plant = foe('tree');
    plant.equipment.body = { ...plant.equipment.body, type: 'plant' };
    const water = content.creature('elemental/water_element', 'water', 'goblins', 4);
    const spell = lookup('horrid_wilting'), known = new Reckoned(mage);
    expect([man, plant, water].map(f => HarmAhead.of(spell, known, f)?.[1])).toEqual([120, 160, 160]);
    const dead = { ...foe('dead'), traits: ['undead'] };
    const { context, cast } = trial(mage, [man, dead, water, plant]);
    context.castingLevel = 1;
    cast('horrid_wilting');
    expect(context.events.flatMap(e => e.type === 'save' ? [[e.target, e.difficulty]] : []))
      .toEqual([['foe', 24], ['water', 24], ['tree', 24]]);
    expect(dead.hp).toBe(300);
  });

  it('matches the source level, school and resolution for each arcane spell', () => {
    for (const id of ['slow', 'control_undead', 'mass_charm', 'wail_of_the_banshee', 'horrid_wilting']) {
      const row = SpellFidelity.row(id, SpellFidelity.map[id]!);
      expect(row.grades).toEqual({ structural: 'pass', resolution: 'pass', identity: 'proved' });
      expect(row.target.verdict).toBe('exact');
      expect(row.dc.verdict).toBe('exact');
    }
  });

  it('rejects ambiguous or empty budgets', () => {
    const slow = lookup('slow').effects[0]!;
    expect(() => SpellTargets.validate({ ...slow, hitDice: 4 })).toThrow('Invalid spell group');
    expect(() => SpellTargets.validate({ ...slow, group: { creaturesPerLevel: 0 } })).toThrow('Invalid spell group');
  });
});

describe('accepting or resisting a spell', () => {
  const priest = (spell: string) => ({ ...adept([spell]), classId: 'cleric', wisdom: 22 });
  const ward = () => ({ id: 'resistant_to_spells', amount: 80, remaining: 20 });
  it('uses the source save once at the level of each book’s version', () => {
    const willing = Content.abilities.filter(a => a.spell?.willingAllies);
    const gifts = willing.filter(a => a.effects.some(e => e.target === 'creature'));
    expect(willing.filter(a => !gifts.includes(a)).map(a => a.id).sort()).toEqual(['darkvision_mass', 'dimension_step']);
    expect(gifts.length).toBeGreaterThanOrEqual(60);
    for (const { id, spell, effects } of gifts) {
      const source = id === 'resist_energy_mass' ? { save: 'Fortitude negates', sr: 'Yes' }
        : ['superior_invisibility', 'dimension_hop', 'animalistic_power', 'animalistic_power_mass', 'fly_mass'].includes(id)
          ? { save: 'Will negates', sr: 'Yes' }
        : SpellFidelity.spells[SpellFidelity.map[id]!]!;
      const caster = spell!.tradition === 'divine' ? priest(id) : adept([id]);
      const subject = effects[0]?.targetTrait === 'animal'
        ? { ...content.creature('wolf', 'subject', 'goblins', 1), constitution: 80 } : foe('subject', 80, 80);
      const { cast, context } = trial(caster, [subject]);
      cast(id === 'dimension_hop' ? 'dimension_hop__rear' : id, subject.id);
      expect(context.events.filter(e => e.type === 'save'), id).toMatchObject([{
        target: subject.id, kind: source.save.split(' ')[0]!.toLowerCase(), difficulty: 16 + spell!.level,
      }]);
      expect(!!spell!.resistance, id).toBe(source.sr.startsWith('Yes'));
      expect(effects.every(e => e.onResist === 'negate'), id).toBeTrue();
    }
  });
  it('hides a willing bearer across both books and allows an unwilling one to resist', () => {
    for (const id of ['invisibility', 'invisibility_divine', 'invisibility_greater', 'superior_invisibility']) {
      const caster = id.endsWith('divine') ? priest(id) : adept([id]);
      const ally = { ...foe('ally'), team: caster.team }, other = foe('other');
      ally.statuses.push(ward());
      other.statuses.push(ward());
      const { cast, context } = trial(caster, [ally, other]);
      cast(id, ally.id);
      cast(id, other.id);
      expect(Effects.modifiers(ally).invisible).toBeTrue();
      expect(Effects.modifiers(other).invisible).toBeFalsy();
      expect(context.events.filter(e => e.type === 'resist' || e.type === 'save'))
        .toMatchObject([{ type: 'resist', target: 'other' }]);
    }
  });
  it('loses the entire emanation when the bearer saves or resists', () => {
    for (const id of ['magic_circle_law', 'magic_circle_good', 'magic_circle_evil', 'magic_circle_chaos_arcane',
      'invisibility_sphere']) {
      const caster = adept([id]), other = foe('other', 80), ally = { ...foe('ally'), team: caster.team };
      other.statuses.push(ward());
      const { cast, context } = trial(caster, [ally, other]);
      cast(id, other.id);
      expect(context.events.filter(e => e.type === 'save' || e.type === 'resist'))
        .toMatchObject([{ type: id === 'invisibility_sphere' ? 'resist' : 'save', target: 'other' }]);
      expect(ally.statuses).toHaveLength(0);
      expect(other.statuses).toHaveLength(1);
    }
  });
  it('keeps a sphere in one rank while mass invisibility reaches both', () => {
    for (const id of ['mass_invisibility', 'invisibility_sphere']) {
      const caster = adept([id]), front = { ...foe('front'), team: caster.team };
      const { cast, context } = trial(caster, [front, foe()]);
      cast(id, front.id);
      expect(!!Effects.modifiers(caster).invisible).toBe(id === 'mass_invisibility');
      expect(Effects.modifiers(front).invisible).toBeTrue();
      expect(context.events.some(e => e.type === 'save')).toBeFalse();
    }
  });
  it('adds one subject per four full levels to both parts of Remove Fear', () => {
    for (const level of [3, 4, 7, 8]) {
      const caster = priest('remove_fear');
      const group = ['first', 'second', 'last'].map(id => ({ ...foe(id), team: caster.team,
        statuses: [{ id: 'fear', remaining: 2 }] }));
      const { cast, context } = trial(caster, group);
      context.castingLevel = level;
      context.fighters = [...group, caster];
      cast('remove_fear', 'last');
      expect(group.map(f => f.statuses.map(s => s.id))).toEqual([
        [level >= 4 ? 'heartened' : 'fear'], [level >= 8 ? 'heartened' : 'fear'], ['heartened']]);
    }
  });
  it('counts a resisting primary against Mass Endurance and fills spare places with willing allies only', () => {
    for (const id of ['bears_endurance_mass', 'bears_endurance_mass_arcane']) {
      const caster = id.endsWith('arcane') ? adept([id]) : priest(id);
      const first = foe('first', 80), other = foe('other'), ally = { ...foe('ally'), team: caster.team };
      const last = { ...foe('last'), team: caster.team };
      ally.statuses.push(ward());
      const { cast, context } = trial(caster, [other, ally, last, first]);
      context.castingLevel = 2;
      context.fighters = [other, ally, last, first, caster];
      cast(id, first.id);
      expect(context.events.flatMap(e => e.type === 'save' ? [[e.target, e.difficulty]] : [])).toEqual([['first', 22]]);
      expect(context.events.some(e => e.type === 'resist')).toBeFalse();
      expect([caster, first, other, ally, last].map(f => f.statuses.find(s => s.id === 'srd_enduring')?.remaining ?? 0))
        .toEqual([0, 0, 0, 20, 0]);
      expect(caster.slots![5]).toBe(1);
    }
  });
  it('checks resistance before one Fortitude save for both parts of Regenerate', () => {
    const caster = priest('regenerate'), blocked = foe('blocked'), saved = foe('saved', 80, 80);
    blocked.statuses.push(ward());
    for (const f of [blocked, saved]) {
      f.hp = 10;
      f.statuses.push({ id: 'exhausted', remaining: 10 });
    }
    const { cast, context } = trial(caster, [blocked, saved]);
    cast('regenerate', blocked.id);
    cast('regenerate', saved.id);
    expect(context.events.flatMap(e => e.type === 'resist' || e.type === 'save' ? [[e.type, e.target]] : []))
      .toEqual([['resist', 'blocked'], ['save', 'saved']]);
    for (const f of [blocked, saved]) {
      expect(f.hp).toBe(10);
      expect(f.statuses.some(s => s.id === 'exhausted')).toBeTrue();
    }
  });
  it('gives willing recipients the right defences through their own spell resistance', () => {
    for (const [id, status, rounds] of [
      ['true_seeing_divine', 'truesight', 170], ['protection_from_energy_arcane', 'protected_from_fire', 1700],
      ['death_ward', 'death_ward', 170], ['heroism', 'heroic', 1700], ['greater_heroism', 'great_heroism', 170],
      ['protection_from_fire', 'protected_from_fire', 1700], ['resistance', 'resistant', 10],
      ['resistance_divine', 'resistant', 10], ['stoneskin_arcane', 'stoneskin', 17], ['true_sight', 'truesight', 170],
    ] as const) {
      const caster = lookup(id).spell?.tradition === 'divine' ? priest(id) : adept([id]);
      const friend = { ...foe('friend'), team: caster.team };
      friend.statuses.push(ward());
      const { cast, context } = trial(caster, [friend]);
      const before = Effects.saveModifier(friend, 'will');
      cast(id, friend.id);
      const held = friend.statuses.find(s => s.id === status);
      expect(held?.remaining, id).toBe(rounds);
      expect(context.events.some(e => e.type === 'resist' || e.type === 'save')).toBeFalse();
      const mods = Effects.modifiers(friend);
      if (id === 'death_ward') { expect(mods.immune).toContain('drain'); }
      else if (status === 'truesight') { expect(mods.seeInvisible).toBeTrue(); }
      else if (id === 'stoneskin_arcane') { expect(held?.amount).toBe(150); }
      else if (status === 'protected_from_fire') { expect(held?.absorbs).toEqual({ fire: 120 }); }
      else {
        const bonus = id === 'heroism' ? 2 : id === 'greater_heroism' ? 4 : 1;
        expect(Effects.saveModifier(friend, 'will') - before).toBe(bonus);
      }
    }
  });
  it('distinguishes the three restorations by the injuries they lift', () => {
    for (const [id, left] of [['minor_restoration', ['drained', 'confused']], ['restoration', ['confused']],
      ['major_restoration', []]] as const) {
      const caster = priest(id), friend = { ...foe('friend'), team: caster.team };
      for (const injury of ['fatigue', 'drained', 'confused']) { friend.statuses.push({ id: injury, remaining: 3 }); }
      trial(caster, [friend]).cast(id, friend.id);
      expect(friend.statuses.map(s => s.id)).toEqual([...left]);
    }
  });
});

describe('caster-centred protections', () => {
  it('wards the caster’s rank for exactly one round per level, counting the caster first', () => {
    for (const id of ['holy_aura', 'unholy_aura', 'cloak_of_chaos', 'shield_of_law']) {
      const caster = { ...adept([id]), classId: 'cleric', wisdom: 22, innate: [id],
        innateSpells: { [id]: { castingLevel: 2, uses: 1 } } };
      const near = { ...foe('near'), team: caster.team };
      const far = { ...content.character('mage', 'far', caster.team), dexterity: 1 };
      const spare = { ...foe('spare'), team: caster.team }, enemy = foe();
      const others = [far, enemy, near, spare];
      const battle = new Battle({ id, combatants: [caster, ...others], abilities: Content.abilities }, id, 100);
      expect(battle.legalCommands().filter(c => c.ability === id).map(c => c.target)).toEqual([caster.id]);
      battle.step({ actor: caster.id, target: caster.id, ability: id });
      const statuses = (who: string) => battle.state.combatants.find(f => f.id === who)!.statuses;
      expect([caster, ...others].map(f => statuses(f.id).map(s => s.id)))
        .toEqual([['divine_guard', id], [], [], ['divine_guard', id], []]);
      for (const remaining of [1, 0]) {
        for (let n = 0; n < 8; n++) {
          const wait = battle.legalCommands().find(c => c.ability === 'wait')!;
          if (battle.step(wait).some(e => e.type === 'initiative')) { break; }
        }
        expect(statuses(near.id).map(s => s.remaining)).toEqual(remaining ? [1, 1] : []);
      }
      expect(SpellFidelity.row(id, SpellFidelity.map[id]!).target.verdict).toBe('exact');
    }
  });
});

it('starts counting down Rage only after concentration ends', () => {
  const caster = adept(['rage'], 6), ally = { ...foe('ally'), team: caster.team };
  const b = new Battle({ id: 'rage', combatants: [caster, ally, foe()], abilities: Content.abilities }, 'hall', 100);
  const act = (id: string) => {
    const command = b.legalCommands().find(c => c.ability === id && (id !== 'rage' || c.target === ally.id));
    expect(command?.actor, id).toBe(caster.id);
    b.step(command!);
    for (let i = 0; i < 3 && b.state.actor !== caster.id; i++) {
      b.step(b.legalCommands().find(c => c.ability === 'wait')!);
    }
  };
  const remaining = () => b.state.combatants.find(f => f.id === ally.id)!.statuses
    .find(s => s.id === 'battle_rage')?.remaining;
  act('rage');
  expect(remaining()).toBe(6);
  act('maintain_concentration');
  expect(remaining()).toBe(6);
  act('wait');
  expect(remaining()).toBe(5);
});
