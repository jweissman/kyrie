import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Advancement } from '../../src/rules/advancement';
import { PerkText } from '../../src/presentation/perk-text';
import { Traits } from '../../src/ports/traits';

// Toughness is the SRD's: three hit points, once, and nothing else (OR-11016). Orsino's was armour: one harder to hit,
// a tenth off all harm and two better against death.
const content = new Content('toughness');
const warrior = (traits: string[]) => content.createCreature(ItemCatalog.canon, 'w',
  { raceId: 'human', classId: 'warrior', level: 1, traits });
const fights = (c: ReturnType<typeof warrior>) => Effects.combatant(CombatProjection.fighter(ItemCatalog.canon, c, 'fighters'));
describe('toughness', () => {
  it('gives three hit points and changes nothing else of how one fights', () => {
    const tough = warrior(['toughness']), plain = structuredClone(tough);
    plain.traits = plain.traits!.filter(t => t !== 'toughness');
    const brave = warrior(['brave']);
    expect([tough.traits!.includes('toughness'), tough.base.maxHp - brave.base.maxHp, tough.state.hp])
      .toEqual([true, 3, tough.base.maxHp]);
    expect(fights(tough)).toEqual(fights(plain));
  });
  it('gives them once: a level gained brings what the die and Constitution bring', () => {
    const [tough, plain] = [warrior(['toughness']), warrior(['brave'])];
    for (const c of [tough!, plain!]) { c.state.experience = Advancement.threshold(3); Advancement.train(c, 'seed'); }
    expect([tough!.base.level, tough!.base.maxHp - plain!.base.maxHp]).toEqual([3, 3]);
  });
  it('is said as what it does', () => {
    expect(PerkText.changes(Traits.of('toughness')!)).toBe('+3 hit points');
  });
});
