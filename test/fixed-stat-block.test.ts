import { ItemCatalog } from '../src/item-catalog';
import { afterAll, describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { CanonRuntime } from '../src/canon/canon-runtime';
import { CanonValidation } from '../src/canon/canon-validation';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import { CreatureSchema, type Creature } from '../src/creature';
import { CreatureVariants, type Variation } from '../src/creature-variants';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import type { Modifiers } from '../src/rules/modifiers';
import { CharacterSheets } from '../src/presentation/character-sheet';

// A fixed stat block's saves and attack bonus (proof-slices.md, step 2), proved on the SRD rat, rat/cellar: made by
// the ordinary creature path at any rank, it is the same rat (its hit point, scores, bite, the bonus it bites at and
// its saves), and a save and a reload give it back exactly; the roll, its forecast and the page read one to-hit. The
// base rat now keeps the SRD's quarter Hit Die and bite; its unmodeled saves still grow with level. This spec is
// rat/cellar's play-identity test (the
// concordance names it).
const content = new Content('fixed-stat-block');
const fighter = (c: Creature) => CombatProjection.fighter(ItemCatalog.canon, c, 'goblins');
const kinds = ['fortitude', 'poison', 'paralyze', 'reflex', 'will', 'sleep', 'charm'];
const saves = (c: Creature) => {
  const f = fighter(c), scores = Effects.scores(f) as Record<string, number>;
  return kinds.map(k => Fighting.statMod(scores[Canon.rules.saveKinds[k]!]!) + f.level + Effects.saveModifier(f, k));
};
// What the rat is, as a fighter sees it: hit points, scores, blows, to-hit and saves.
const sheet = (c: Creature) => {
  const f = fighter(c);
  return { hp: c.base.maxHp, scores: [f.strength, f.dexterity, f.constitution, f.intelligence, f.wisdom, f.charisma],
    blows: (f.equipment.routine ?? [f.equipment.weapon]).map(w => w.damage), toHit: Fighting.toHit(Effects.combatant(f))
      + Math.floor(f.level / 2), saves: saves(c) };
};
describe('the SRD rat, a fixed stat block', () => {
  it('shows the effective base and save feat on the sheet, with a separate bonus for fear', () => {
    const hero = content.createCreature(ItemCatalog.canon, 'hero', {
      raceId: 'human', classId: 'warrior', level: 12 });
    // Isolate the feat from the warrior's own bonuses against fear and charm.
    hero.traits = ['iron_will'];
    hero.base.wisdom = 10;
    const will = () => CharacterSheets.saves(ItemCatalog.canon, hero).find(row => row.short === 'WIS')!;
    expect(will().line).toBe('WIS save +6');
    hero.state.conditions.push({ id: 'heartened', remaining: 3 });
    expect(will().line).toBe('WIS save +6 · fear +10');
    hero.state.conditions.push({ id: 'drained', remaining: 1, clock: 'until-removed' });
    expect(will().line).toBe('WIS save +5 · fear +9');
  });
  it('is the same rat at every rank it is met at, and saves and bites as the SRD has it', () => {
    const ranks = [1, 3, 6].map(level => sheet(content.createCreature(ItemCatalog.canon, `r${level}`, { raceId: 'rat/cellar', level })));
    expect(ranks[1]).toEqual(ranks[0]!);
    expect(ranks[2]).toEqual(ranks[0]!);
    expect(ranks[0]).toMatchObject({ hp: 1, scores: [2, 15, 10, 2, 12, 2], blows: ['1d3'], saves: [2, 2, 2, 4, 1, 1, 1] });
  });
  it('gives the base rat the SRD quarter Hit Die, one hit point and signed bite', () => {
    const rats = [1, 3, 6].map(level => content.createCreature(ItemCatalog.canon, `plain${level}`, {
      raceId: 'rat', level
    }));
    expect(rats.map(r => [r.base.maxHp, CanonRuntime.hitDice({ raceId: r.raceId, level: r.base.level })]))
      .toEqual([[1, 0.25], [1, 0.25], [1, 0.25]]);
    const rat = Effects.combatant(fighter(rats[0]!));
    expect(rat.weapon).toMatchObject({ damage: '1d3', attackBonus: 4, damageBonus: -4 });
    expect([1, 2, 3].map(rolled => Fighting.weaponDamage(rat, rolled, false).amount)).toEqual([1, 1, 1]);
  });
  it('hits SRD AC 15 half the time at any rank, by the roll and its forecast alike', () => {
    for (const level of [1, 4, 9]) {
      const rat = Effects.combatant(fighter(content.createCreature(ItemCatalog.canon, `h${level}`, { raceId: 'rat/cellar', level })));
      const mark = { ...rat, armorAc: 5, dexterity: 10, modifiers: {}, fixedToHit: undefined };
      expect([level, Fighting.chance(rat, mark)]).toEqual([level, 0.5]);
      expect([level, Fighting.attack(rat, mark, () => 10).need]).toEqual([level, 11]);
    }
  });
  it('bites for 1d3-4 with the SRD minimum of one', () => {
    const creature = content.createCreature(ItemCatalog.canon, 'bite', { raceId: 'rat/cellar', level: 1 });
    const rat = Effects.combatant(fighter(creature));
    expect(rat.weapon.damageBonus).toBe(-4);
    expect([1, 2, 3].map(rolled => Fighting.weaponDamage(rat, rolled, false).amount)).toEqual([1, 1, 1]);
    expect(CharacterSheets.fighting(ItemCatalog.canon, creature).find(b => b.label === 'Strikes with')?.value)
      .toContain('1d3 - 4 piercing (minimum 1)');
  });
  it('comes back from a save as it went', () => {
    const rat = content.createCreature(ItemCatalog.canon, 'kept', { raceId: 'rat/cellar', level: 4 });
    const again = JSON.parse(JSON.stringify(rat)) as Creature;
    expect(() => CreatureSchema.validate(again, ItemCatalog.canon)).not.toThrow();
    expect(sheet(again)).toEqual(sheet(rat));
  });
  it('leaves a point of its bite through mail, though not through a whole immunity or a reduction', () => {
    const bite = (defender: Modifiers, least = true) => Fighting.mitigate(1, 'piercing',
      { bonus: 0, defender, physical: ['piercing'], least }).amount;
    expect(bite({ resistances: { piercing: 0.1 } })).toBe(1);
    expect([bite({ resistances: { piercing: 1 } }), bite({ damageReduction: 1 })]).toEqual([0, 0]);
    expect(bite({ resistances: { piercing: 0.1 } }, false)).toBe(0);
  });
  it('leaves the base rat\'s unmodeled saves to its level', () => {
    const low = saves(content.createCreature(ItemCatalog.canon, 'o1', { raceId: 'rat', level: 1 }));
    expect(saves(content.createCreature(ItemCatalog.canon, 'o6', { raceId: 'rat', level: 6 }))).not.toEqual(low);
  });
});

const variations = CreatureVariants.variations as Record<string, Variation>;
afterAll(() => { delete variations.t_loose; });
describe('a fixed stat block\'s saves and attack bonus', () => {
  it('are refused without Hit Dice beside them, and unless the saves are the three', () => {
    variations.t_loose = { axis: 'breed', word: 'loose', says: 'as the book has it', kinds: ['animal'],
      saves: { fortitude: 0, reflex: 2 } as never, attackBonus: 1, unplaced: true };
    const problems = CanonValidation.problems();
    expect(problems.some(p => p.includes('t_loose') && p.includes('saves are Fortitude, Reflex and Will'))).toBe(true);
    expect(problems.some(p => p.includes('t_loose') && p.includes('want its Hit Dice beside them'))).toBe(true);
  });
});
