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
    AttackRoutine.strike(owl, 'melee', [], () => { blows++; return false; });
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
