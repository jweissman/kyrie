import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Effects } from '../../src/effects';
import { ItemCatalog } from '../../src/item-catalog';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { BattleLines } from '../../src/presentation/battle-line';
import { Fighting } from '../../src/rules/fighting';
import type { Creature } from '../../src/creature';

// One armour class, one reckoning (OR-10211; impatient-presser-v3-2, P85/P116: ring mail read armour class 5 on Tam's
// sheet and 3 on Laucian's; careful-reader-v3-6, P30: "armour class 6" beside "a common foe needs 14 or more"). The
// character page (BattleLines), a member's or hireling's sheet (CharacterSheets.fighting) and the fight (Fighting
// .attack, on the fight's own fighter) read one armour class; the sheet says what it is made of (the armour, the
// wearer's Dexterity, what else they have), so that two wearers of one armour are told apart; and "a common foe
// needs" is the die a first-level foe needs in the fight itself.
describe('one armour class', () => {
  const content = new Content('armour-class');
  const mk = (id: string, asked: object): Creature => content.createCreature(ItemCatalog.canon, id, asked as never);
  const people = [mk('tam', { classId: 'warrior', raceId: 'human' }), mk('laucian', { classId: 'warrior', raceId: 'elf' }),
    mk('sibyl', { classId: 'ranger', raceId: 'human' }), mk('ilse', { classId: 'mage', raceId: 'elf' })];
  const foe = mk('foe', { classId: 'warrior', raceId: 'human' });
  const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [...people, foe]), [
    ...people.map(c => ({ creatureId: c.id, team: 'fighters' as const })), { creatureId: 'foe', team: 'goblins' }],
  { seed: 'armour' });
  for (const c of people) {
    it(`reads ${c.name}'s alike on the sheet, the character page and in the fight`, () => {
      const said = CharacterSheets.fighting(ItemCatalog.canon, c), armour = said.find(b => b.label === 'Armour')!.value;
      const ac = Number(/armour class (-?\d+)/.exec(armour)![1]);
      const fighter = battle.state.combatants.find(f => f.id === c.id)!, attacker = battle.state.combatants
        .find(f => f.id === 'foe')!;
      expect(BattleLines.of(ItemCatalog.canon, c).armour).toBe(ac);
      expect(Fighting.armorClass(Effects.combatant(fighter))).toBe(ac);
      // What it is made of adds up to it.
      const made = /: 10(?:, less ([^,)]+(?:, [^,)]+)*))?(?:, more ([^)]+))?\)/.exec(armour);
      const sum = (s?: string) => [...(s ?? '').matchAll(/(\d+) for/g)].reduce((n, m) => n + Number(m[1]), 0);
      expect(made ? 10 - sum(made[1]) + sum(made[2]) : 10).toBe(ac);
      // A common foe: a first-level one, unaided, as the fight rolls it.
      const need = Number(/needs (\d+) or more/.exec(said.find(b => b.label === 'To be struck')!.value)![1]);
      const plain = { ...Effects.combatant(attacker), level: 1, modifiers: {}, fixedToHit: 0,
        weapon: { ...Effects.combatant(attacker).weapon, attackBonus: undefined } };
      let draws = 0;
      expect(Fighting.attack(plain as never, Effects.combatant(fighter), () => draws++ === 0 ? need : 1).success)
        .toBe(true);
      draws = 0;
      const under = Fighting.attack(plain as never, Effects.combatant(fighter),
        () => draws++ === 0 ? need - 1 : 1).success;
      expect(need <= 2 || !under).toBe(true);
    });
  }
});
