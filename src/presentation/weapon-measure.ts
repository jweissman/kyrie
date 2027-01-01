import type { Modifiers } from '../rules/modifiers';
import type { ItemCatalog } from '../item-catalog';
import { CombatProjection } from '../combat-projection';
import { Effects } from '../effects';
import { Fighting } from '../rules/fighting';
import type { Creature } from '../creature';

// One reckoning of how a member strikes with a weapon (OR-10211; careful-reader-v3-7, P129: the store had said "a club
// — as good as your shortbow" and "a javelin — better than your shortbow" by the die alone, while the sheet gave the
// shortbow 1d4 + 4, landing on 6 or more): the weapon's die, what the member adds to a blow with it (the quality its
// kind is struck with, and a rage's, a blessing's, a perk's), what they need on the die against someone unarmoured,
// and the harm a blow does on the mean, its chance to land counted. The sheet says it (CharacterSheet.fighting); the
// store compares a weapon for sale with the one in hand by it (PurchaseCompare), as the one who would wield it.
export interface Blow { name: string; damage: string; type: string; bonus: number; added: string; need: number;
  floor: boolean; mean: number }
export class WeaponMeasure {
  // Restrictions that the damage dice and the number needed on the d20 cannot show.
  static conditions(m: Modifiers): { label: string; value: string }[] {
    const limits = [m.noActions && 'cannot act', m.noSpellcasting && 'cannot cast spells',
      m.noMissiles && 'missiles cannot land'].filter(Boolean);
    return [...m.missChance ? [{ label: 'Unsteady aim', value: `${m.missChance} in a hundred blows go astray` }] : [],
      ...m.allRolls ? [{ label: 'Combat rolls', value: (m.allRolls > 0 ? '+' : '') + m.allRolls + ' on the d20' }] : [],
      ...m.extraAttacksPerTurn ? [{ label: 'Blows', value: `${m.extraAttacksPerTurn} more in a turn` }] : [],
      ...m.rangedConcealment ? [{ label: 'Missile cover', value: `${m.rangedConcealment}% miss chance` }] : [],
      ...m.seeInvisible ? [{ label: 'Sight', value: 'can see invisible creatures' }] : [],
      ...m.darkvision ? [{ label: 'In the dark', value: 'fights as well as in the light' }] : [],
      // What a ring of turning does to a spell aimed at its wearer alone, and to whoever casts one they resist.
      ...m.turnOnSave ? [{ label: 'A spell at them alone', value: 'the better of two throws resists it; a 20 may turn it back' }]
        : [],
      ...m.reflectSpellChance ? [{ label: 'Spells turned back',
        value: `${Math.round(100 * m.reflectSpellChance)} in a hundred aimed at them alone` }] : [],
      ...m.spellSaveDamage ? [{ label: 'A spell resisted', value: `harms whoever cast it (${m.spellSaveDamage})` }] : [],
      ...limits.length ? [{ label: 'Restrictions', value: limits.join(', ') }] : []];
  }
  static of(catalog: ItemCatalog, c: Creature): Blow {
    const f = CombatProjection.fighter(catalog, c, 'fighters'), combatant = Effects.combatant(f), weapon = combatant.weapon;
    const missile = weapon.missile === true, stat = missile ? combatant.dexterity : combatant.strength;
    const own = weapon.damageBonus ?? (weapon.lesser ? 0 : Math.max(0, Fighting.statMod(stat)));
    const need = Math.max(2, Fighting.thac0(f.level) - 10 - Fighting.toHit(combatant));
    // A number into the blow's own, a die beside it ("1d8 + 3 slashing", "1d8 + 2 + 1d4 slashing").
    const m = Effects.modifiers(f), extra = [m.bonusDamage, missile ? undefined : m.bonusMeleeDamage];
    const bonus = own - (m.weaponPenalty ?? 0) + extra.reduce<number>((n, x) => n + (typeof x === 'number' ? x : 0), 0);
    const added = extra.filter(x => typeof x === 'string' && x.trim()).map(x => ` + ${String(x)}`).join('');
    const harm = Math.max(1, this.dice(weapon.damage) + bonus + this.dice(added));
    const lands = missile && m.noMissiles ? 0 : 1 - Math.min(100, m.missChance ?? 0) / 100;
    return { name: weapon.name, damage: weapon.damage, type: weapon.type, bonus, added, need,
      floor: weapon.damageBonus !== undefined && bonus < 0, mean: harm * lands * Math.min(1, (21 - need) / 20) };
  }
  // The same member with another weapon in hand in place of theirs (the store's ware, as they would wield it).
  static wielding(catalog: ItemCatalog, c: Creature, kind: string): Blow {
    const inventory = (c.state.inventory ?? []).map(i => i.equipped && catalog.find(i.definition)?.slot === 'weapon'
      ? { ...i, equipped: false } : i);
    return this.of(catalog, { ...c, state: { ...c.state,
      inventory: [...inventory, { id: `${c.id}__weighed`, definition: kind, equipped: true }] } } as Creature);
  }
  // The mean of the dice written ("1d8", "2d4 + 1d6"): each die's middle.
  private static dice(text: string): number {
    return [...text.matchAll(/(\d+)d(\d+)/g)].reduce((n, d) => n + Number(d[1]) * (Number(d[2]) + 1) / 2, 0);
  }
}
