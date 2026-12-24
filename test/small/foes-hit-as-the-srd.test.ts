import { describe, expect, it } from 'bun:test';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';
import { ItemCatalog } from '../../src/item-catalog';
import { Fighting } from '../../src/rules/fighting';

// A foe's blow lands on a person as often as the SRD says (OR-11018). A person's armour class is 10 less what they wear
// and their Dexterity, 20 less the SRD's; the foe's to-hit had been worked out against 21 less it, and every bite and
// blow landed one time in twenty too seldom (a dire rat on mail 40 in 100, the SRD's 45). Read at three armours, on a
// person quick and slow, for a block's own bonus, a routine's lesser blows and a beast's natural ones.
const content = new Content('foes-hit');
const wenna = Effects.combatant(CombatProjection.fighter(ItemCatalog.canon,
  content.createCreature(ItemCatalog.canon, 'wenna', { raceId: 'human', classId: 'warrior' }), 'fighters'));
const person = (armorAc: number, dexterity: number) => ({ ...wenna, armorAc, dexterity, hide: 0, modifiers: {} });
const srd = (bonus: number, armour: number, dexterity: number) =>
  Math.min(19, Math.max(1, 21 - (10 + armour + Fighting.statMod(dexterity) - bonus))) / 20;
const armours = [0, 5, 8].flatMap(a => [[a, 10], [a, 16]] as const);
describe('a foe strikes a person as often as the SRD says', () => {
  for (const [kind, bonuses] of [['rat/cellar', [4]], ['rat/midden', [4]], ['dog/drove', [2]], ['ghoul/barrow', [2, 0, 0]],
    ['owlbear/fell', [9, 9, 4]]] as const) {
    it(`${kind}, unarmoured, in mail and in plate`, () => {
      for (const level of [1, 5]) {
        const foe = content.creature(kind, kind, 'goblins', level);
        const strikes = foe.equipment.routine ?? [foe.equipment.weapon];
        for (const [armour, dexterity] of armours) {
          const mark = person(armour, dexterity);
          const lands = strikes.map(weapon => Fighting.chance({ ...Effects.combatant(foe), weapon }, mark));
          expect([armour, dexterity, ...lands])
            .toEqual([armour, dexterity, ...bonuses.map(b => srd(b, armour, dexterity))]);
        }
      }
    });
  }
  it('a foe struck by a foe, as the SRD says too', () => {
    const [ghoul, rat] = ['ghoul/barrow', 'rat/cellar'].map(k => Effects.combatant(content.creature(k, k, 'goblins', 1)));
    // The ghoul's armour class is the SRD's 14, the rat's bite +4; the rat's class 14, the ghoul's bite +2.
    expect([Fighting.chance(rat!, ghoul!), Fighting.chance(ghoul!, rat!)]).toEqual([0.55, 0.45]);
  });
  it('a zombie, its blows from its level and scores', () => {
    const zombie = Effects.combatant(content.creature('zombie', 'z', 'goblins', 1));
    const best = Math.max(Fighting.statMod(zombie.strength), Fighting.statMod(zombie.dexterity));
    for (const [armour, dexterity] of armours) {
      expect(Fighting.chance(zombie, person(armour, dexterity))).toBe(srd(2 + best, armour, dexterity));
    }
  });
});
