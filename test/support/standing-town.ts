import { Tiny } from './tiny';
import { TownStanding } from '../../src/world/town-standing';
import type { Nature } from '../../src/world/town-natures';
import { ModuleWriter } from 'kyr-lang';

// The reference town's path to companionship (data/generation/town/bond.kyrt, OR-2520) in a fragment: the town's
// three, its shrine and altar, its store and the stair under the stones, and the path written for them as
// TownStanding writes it for a drawn world, the keeper's nature and role given (never drawn), on the smallest horizon
// it reads: the bonds, the shrine's devotion and the store's services. Trader 2 (Finnan) beside them, who deals in
// what the woods give (OR-2521): her house, three stands of woundwort on the green to sell her, and the old stones up
// the path, her nature and role given too.
export const even: Nature['grades'] = { empathy: 3, integrity: 3, faith: 3, wit: 3, demeanor: 3 };
export class StandingTown {
  static readonly horizon = ['bonds', 'devotion', 'services', 'belongings', 'probing'];
  static nature(role: string, nature = 'guardian', grades: Partial<Nature['grades']> = {}): Nature {
    return { nature, role, grades: { ...even, ...grades } };
  }
  static kyr(keeper: Nature, edit: (lines: string) => string = x => x, coin = 30,
    innkeeper = StandingTown.nature('crafter', 'artisan')): string {
    const merchant = StandingTown.nature('inspector');
    return [
      'Place oak "Oakhythe" is settlement at 0, 0.',
      'Place oak_green "the green" is room within oak at 1, 1 outdoors.',
      'Place oak_shrine "the shrine of Lugh" is room within oak at 0, 1 indoors.',
      'Passage oak_shrine_door "the shrine\'s doorway" is doorway between oak_shrine and oak_green.',
      'Place oak_shop "Levan\'s store" is room within oak at 2, 1 indoors.',
      'Passage oak_shop_door "Levan\'s door" is door between oak_shop and oak_green.',
      'Place oak_taproom "Finnan\'s house" is room within oak at 1, 0 indoors.',
      'Place oak_ud "the stair under the fallen stones" is room within oak at 1, 7 underground.',
      'Passage oak_down "the steps down" is steps between oak_green and oak_ud.',
      'Person oak_priest "Samwise" at oak_shrine { Role "priestess of Lugh". Ancestry human. Calling cleric. Peaceable. Pronouns she. }',
      'Person oak_merchant "Levan" at oak_shop { Role "keeper of the store". Ancestry human. Peaceable. Pronouns she. Sells rations for 2 coin from 8. Sells lamp_oil for 1 coin from 6. }',
      'Passage oak_inn_door "Finnan\'s door" is door between oak_taproom and oak_green.',
      'Place oak_wood_stones "the fallen stones under the beeches" is room within oak at 1, 4 outdoors.',
      'Passage oak_wood_path "the path up into the old woods" is path between oak_green and oak_wood_stones taking 15 minutes.',
      'Person oak_innkeeper "Finnan" at oak_taproom { Role "herb-wife". Ancestry human. Calling ranger. Peaceable. Pronouns she. Buys herbs for 1 coin. }',
      'Initially Assert buysValuables(oak_innkeeper). Initially Set quantity(oak_innkeeper, gold) to 100.',
      ...[1, 2, 3].map(n => `Item oak_wort${n} "a stand of woundwort" is herbs at oak_green.`),
      'Initially Assert buysValuables(oak_merchant). Initially Set quantity(oak_merchant, gold) to 100.',
      'Thing oak_altar "the painted wall of Lugh" at oak_shrine is shrine { }',
      'Initially Assert shrineOf(oak_altar, faith_order). Initially Set offering(oak_altar) to 4.',
      ...['priest', 'merchant', 'innkeeper'].map(p => `Topic oak_${p}_matter with oak_${p} "Ask {oak_${p}} what the matter is in Oakhythe" `
        + `when not toldMatter(oak_${p}, actor) once { Says "'Births and burials.'". On discuss { Assert toldMatter(oak_${p}, actor). } }`),
      edit(TownStanding.write({ t: 'oak', town: 'Oakhythe', called: 'the painted wall of Lugh', faith: 'faith_order',
        pronoun: 'she', dealerPronoun: 'she', natures: { priest: keeper, merchant, innkeeper } }).join('\n')),
      'Company party "You" of 1 at oak_shrine.', `Initially Set quantity(party, gold) to ${coin}.`, 'Goal false.',
    ].join('\n');
  }
  static async start(keeper: Nature, edit?: (lines: string) => string, coin?: number, dealer?: Nature): Promise<Tiny> {
    return Tiny.start(this.kyr(keeper, edit, coin, dealer), { horizon: this.horizon, seed: 'standingWith',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', gear: ['lamp_oil'] } as never] });
  }
  static standing(t: Tiny, who = 'priest'): number {
    return t.world.number(ModuleWriter.call('standingWith', `t__oak_${who}`, 'party'));
  }
  static coin(t: Tiny, of: string): number { return t.world.number(ModuleWriter.call('quantity', of, 'gold')); }
  static fabric(t: Tiny): number { return t.world.number(ModuleWriter.call('fabric', 't__oak_shrine')); }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.test(ModuleWriter.call(name, ...args));
  }
  static labels(t: Tiny): string[] { return t.journey.choices().map(c => c.label); }
  static told(t: Tiny): string { return t.journey.taken.at(-1)?.told ?? ''; }
  // Asked what the matter is, and what the shrine is short of: where every other act of the path begins.
  static async asked(t: Tiny): Promise<void> {
    await t.play('?^Talk to Samwise', '^Ask Samwise what the matter is', '^Ask Samwise what the shrine is short of');
  }
}
