import { describe, expect, it } from 'bun:test';
import { CombatProjection } from '../../../src/combat-projection';
import { Content } from '../../../src/content';
import { Effects } from '../../../src/effects';
import { ItemCatalog } from '../../../src/item-catalog';
import { Fighting } from '../../../src/rules/fighting';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › Fights that cost (the danger round of
// 5 December; the reference loop's first cold round scored Danger 2: "HP stayed at or near full ... auto fights are a
// long run of misses"). A beast or monster of no calling strikes with its natural weapons at the SRD's rate: its
// proficiency and the better of its Strength and Dexterity (FixedStatBlock.natural). Before, it struck by its
// Strength alone, and the first barrow's dead hit a warrior in mail on 17 or 18: a zombie one blow in five, a banshee
// one in seven, a rat one in twenty, so that the company's misses and theirs were most of every fight's lines.
const content = new Content('natural-blows');
const warrior = () => {
  const w = content.createCreature(ItemCatalog.canon, 'w', { raceId: 'human', classId: 'warrior', level: 1 });
  return Effects.combatant(CombatProjection.fighter(ItemCatalog.canon, w, 'fighters'));
};
const chance = (kind: string, level: number, mark: ReturnType<typeof warrior>) => {
  const k = content.createCreature(ItemCatalog.canon, `${kind}${level}`, { raceId: kind, level });
  return Fighting.chance(Effects.combatant(CombatProjection.fighter(ItemCatalog.canon, k, 'goblins')), mark);
};
describe('Conflict › Fights that cost', () => {
  // Measured 5 December against a warrior in mail, AC 18 in the SRD's terms (Westernesse's 3), at the first level: rat
  // 0.25, zombie 0.25, ghoul 0.30, banshee 0.20, spirit 0.20, wolf 0.30, badger 0.15, eel 0.35, centipede 0.20, beetle
  // 0.15 (a mean of 0.235; the SRD's own, 0.15 to 0.35); before, 0.05 to 0.25, a mean of 0.15, the rat one in twenty.
  // Under the SRD's floored modifier (srd-b-1224) Orsino's hand-sized beetle struck one blow in ten: the barrow's
  // beetles are the SRD's giant fire beetles now (beetle/fire), and the rat the SRD's rat.
  it('lets the first barrow\'s beasts and dead strike a warrior in mail at the SRD\'s rate, none one blow in twenty', () => {
    const mark = { ...warrior(), armorAc: 7, dexterity: 10, modifiers: {} };
    expect(Fighting.armorClass(mark)).toBe(3);
    const kinds = ['rat', 'zombie', 'ghoul', 'banshee', 'spirit', 'wolf', 'badger', 'eel', 'centipede', 'beetle/fire'];
    const p = kinds.map(kind => chance(kind, 1, mark));
    expect(kinds.filter((k, i) => p[i]! < 0.15 || p[i]! > 0.5)).toEqual([]);
    expect(p.reduce((a, b) => a + b, 0) / p.length).toBeGreaterThanOrEqual(0.22);
  });
  it('keeps a person of no calling to the blows its scores give it', () => {
    const mark = { ...warrior(), armorAc: 7, dexterity: 10, modifiers: {} };
    const p = content.createCreature(ItemCatalog.canon, 'townsman', { raceId: 'human', level: 1 });
    const f = Effects.combatant(CombatProjection.fighter(ItemCatalog.canon, p, 'goblins'));
    expect(f.fixedToHit).toBeUndefined();
    expect(Fighting.chance(f, mark)).toBeLessThan(0.35);
  });
});
