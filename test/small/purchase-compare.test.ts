import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Tiny } from '../support/tiny';
import { ChoiceKind } from '../../src/presentation/choice-kind';
import { PurchaseCompare } from '../../src/ui/purchase-compare';
import { ItemCatalog } from '../../src/item-catalog';
import { WeaponMeasure } from '../../src/presentation/weapon-measure';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import type { Creature } from '../../src/creature';

// A ware beside what the buyer has on says "your" once (OR-10161, careful-reader-v3-4: "as good as your your bow").
describe('a purchase compared', () => {
  // Splint mail had been sold to a thief as "better than your leather armor", for seventy coin of her seventy-two, and
  // could never be put on (OR-13801).
  it('says of what its buyer\'s calling cannot wear or use only that, and compares what it can', async () => {
    const beside = async (classId: string): Promise<string[]> => {
      const t = await Tiny.start(`Place shop "the shop" is room.
        Person mabel "Mabel" at shop { Role "a smith". Ancestry human. Peaceable. Pronouns she.
          Sells splint for 70 coin from 1. Sells greatsword for 30 coin from 1. Sells dagger for 2 coin from 1. }
        Company party "You" of 1 at shop. Goal false.`,
      { horizon: ['belongings', 'services'], party: [{ name: 'Agnes', raceId: 'human', classId }] });
      t.journey.coin(100);
      const buys = t.look().screen.people.flatMap(p => ChoiceKind.leaves(p.acts)).filter(a => a.does === 'buy_item');
      return ['splint', 'greatsword', 'dagger'].map(k => buys.find(a => a.command?.includes(k))?.versus ?? '');
    };
    expect((await beside('thief')).slice(0, 2)).toEqual(['a thief cannot wear it', 'a thief cannot use it']);
    expect((await beside('warrior'))[0]).toMatch(/^better than your /);
    expect((await beside('thief'))[2]).not.toContain('cannot');
  });
  it('names a thing worn "your" once, its article or its own "your" given up', () => {
    expect(['your shortbow', 'a longsword', 'the leather armor', 'chain mail'].map(n => PurchaseCompare.yours(n)))
      .toEqual(['your shortbow', 'your longsword', 'your leather armor', 'your chain mail']);
  });
  // One reckoning of a blow, the sheet's and the store's (careful-reader-v3-7, P129: "A club — as good as your
  // shortbow", "A javelin — better than your shortbow", by the die alone, beside the sheet's 1d4 + 4 landing on 6 or
  // more). Sibyl, the seventh run's ranger, as she stood in the mill yard (test/fixtures/forecast).
  it('weighs a weapon as its wielder would strike with it, as the sheet says it', () => {
    const sibyl = (JSON.parse(readFileSync('test/fixtures/forecast/talirawe-sibyl-yard.json', 'utf8')) as
      { creatures: Creature[] }[])[0]!.creatures.find(c => c.id === 'region__party_1')!;
    const bow = WeaponMeasure.of(ItemCatalog.canon, sibyl);
    expect(CharacterSheets.fighting(ItemCatalog.canon, sibyl).slice(0, 2).map(b => b.value))
      .toEqual([`shortbow: ${bow.damage} + ${bow.bonus} piercing`, `${bow.need} or more on the die against someone unarmoured`]);
    const weighed = (kind: string) => Math.sign(WeaponMeasure.wielding(ItemCatalog.canon, sibyl, kind).mean - bow.mean);
    expect(['club', 'javelin', 'longbow'].map(weighed)).toEqual([-1, -1, 1]);
  });
});
