import { Tiny } from './tiny';
import { TownStanding } from '../../src/world/town-standing';
import type { Nature } from '../../src/world/town-natures';
import { ModuleWriter } from 'kyr-lang';
import type { BundleSource } from '../../src/campaign/bundle-source';

// The reference town's path to companionship (data/generation/town/bond.kyrt, OR-2520) in a fragment: the town's
// three, its shrine and altar, its store and the stair under the stones, and the path written for them as
// TownStanding writes it for a drawn world, the keeper's nature and role given (never drawn), on the smallest horizon
// it reads: the bonds, the shrine's devotion and the store's services.
export const even: Nature['grades'] = { empathy: 3, integrity: 3, faith: 3, wit: 3, demeanor: 3 };
export class StandingTown {
  static readonly horizon = ['conflict', 'bonds', 'devotion', 'services', 'belongings', 'probing', 'belief'];
  static nature(role: string, nature = 'guardian', grades: Partial<Nature['grades']> = {}): Nature {
    return { nature, role, grades: { ...even, ...grades } };
  }
  static kyr(keeper: Nature, edit: (lines: string) => string = x => x, coin = 30): string {
    const merchant = StandingTown.nature('inspector'), innkeeper = StandingTown.nature('crafter', 'artisan');
    return [
      'Place oak "Oakhythe" is settlement at 0, 0.',
      'Place oak_green "the green" is room within oak at 1, 1 outdoors.',
      'Place oak_shrine "the shrine of Lugh" is room within oak at 0, 1 indoors.',
      'Passage oak_shrine_door "the shrine\'s doorway" is doorway between oak_shrine and oak_green.',
      'Place oak_shop "Levan\'s store" is room within oak at 2, 1 indoors.',
      'Passage oak_shop_door "Levan\'s door" is door between oak_shop and oak_green.',
      'Place oak_taproom "Finnan\'s house" is room within oak at 1, 0 indoors.',
      'Passage oak_inn_door "Finnan\'s door" is door between oak_taproom and oak_green.',
      'Place oak_ud "the stair under the fallen stones" is room within oak at 1, 7 underground.',
      'Passage oak_down "the steps down" is steps between oak_green and oak_ud.',
      'Person oak_priest "Samwise" at oak_shrine { Role "priestess of Lugh". Ancestry human. Calling cleric. Peaceable. Pronouns she. }',
      'Person oak_merchant "Levan" at oak_shop { Role "keeper of the store". Ancestry human. Peaceable. Pronouns she. Sells rations for 2 coin from 8. Sells lamp_oil for 1 coin from 6. Sells rope for 1 coin from 4. }',
      'Person oak_innkeeper "Finnan" at oak_taproom { Role "herb-wife". Ancestry human. Peaceable. Pronouns she. }',
      'Initially Assert buysValuables(oak_merchant). Initially Set quantity(oak_merchant, gold) to 100.',
      'Person oak_traveller "Thea" at oak_taproom { Role "soldier". Ancestry human. Calling warrior. Peaceable. Pronouns she. }',
      // Asserted by the woods' own talk, where they are (woods.kyrt's `dealer`).
      'Relation oak_wood_bound(group).',
      // What the stones' own deep is known by, once it is named (the undertown's).
      'Entity oak_ud_named: fact "Where the old barrow is".',
      'Thing oak_altar "the painted wall of Lugh" at oak_shrine is shrine { }',
      'Initially Assert shrineOf(oak_altar, faith_order). Initially Set offering(oak_altar) to 4.',
      ...['priest', 'merchant'].map(p => `Topic oak_${p}_matter with oak_${p} "Ask {oak_${p}} what the matter is in Oakhythe" `
        + `when not toldMatter(oak_${p}, actor) once { Says "'Births and burials.'". On discuss { Assert toldMatter(oak_${p}, actor). } }`),
      edit(TownStanding.write({ t: 'oak', town: 'Oakhythe', called: 'the painted wall of Lugh', faith: 'faith_order',
        pronoun: 'she', traveller: true, natures: { priest: keeper, merchant, innkeeper } }).join('\n')),
      'Company party "You" of 1 at oak_shrine.', `Initially Set quantity(party, gold) to ${coin}.`, 'Goal false.',
    ].join('\n');
  }
  static async start(keeper: Nature, edit?: (lines: string) => string, coin?: number,
    base?: BundleSource): Promise<Tiny> {
    return Tiny.start(this.kyr(keeper, edit, coin), { horizon: this.horizon, seed: 'standingWith', ...base ? { base } : {},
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
