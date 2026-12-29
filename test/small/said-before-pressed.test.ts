import { describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ChoicePrice } from '../../src/presentation/choice-price';
import { Burden } from '../../src/rules/burden';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// What an act costs besides coin and hours is on its row before it is pressed, not told once it is done
// (impatient-presser-v3-11, 29 December). "Gather up what lies here" took five things, and then "you will go at half
// your pace" (P20); seven coin bought a lantern, and then "It burns oil, and none of you carries any" (P30).
const party = (...gear: string[]) => [{ name: 'Tilda', raceId: 'human', classId: 'warrior', gear }] as never;
// Each on the kernel and the packages it reads (OR-407).
const start = (kyr: string, ...gear: string[]) =>
  Tiny.start(kyr, { horizon: ['belongings', 'services'], party: party(...gear) });
const vault = (weight: number, more = '') => `
  Place vault "the vault" is room.
  Kind rim_kind "a bell-wheel's rim" is treasure worth 6 weighing ${weight}.
  Item rim "a bell-wheel's rim" is rim_kind at vault. Item clapper "a bell-clapper" is rim_kind at vault.
  ${more}
  Company party "You" of 1 at vault.
  Goal false.`;
class Row {
  // What each row of the place stakes, by its words, as every client draws it (Depth.stake).
  static stakes(t: Tiny): Record<string, string | undefined> {
    const menu = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const pages = [0, 1, 2, 3].flatMap(page => MenuTree.question(menu, { kind: 'place', page })?.place ?? []);
    return Object.fromEntries(pages.flatMap(p => p.rows.map(r => [r.label, p.depths?.[r.id]?.stake] as const)));
  }
  static room(t: Tiny): number {
    const c = t.campaign.readout.creatures.find(x => x.id === 't__party_1')!, { catalog } = t.campaign;
    return Burden.capacity(catalog, c) - Burden.load(catalog, c);
  }
}
const pile = 'Gather up what lies here';

describe('what follows from an act', () => {
  it('is on the row of a pile that would slow the company, and on none of one it can carry', async () => {
    const room = Row.room(await start(vault(1))), half = Math.floor(room / 2);
    expect(Object.entries(Row.stakes(await start(vault(half))))).toContainEqual([pile, undefined]);
    const t = await start(vault(half + 1));
    expect(Row.stakes(t)[pile]).toBe('heavy · half your pace');
    await t.play(pile);
    expect(t.journey.latest).toContain('you will go at half your pace');
  });
  // A sack that lies with the rest carries its share of it; and a company that goes slowly already goes no slower.
  it('counts what a pack among it carries, and is said of a company at its own pace alone', async () => {
    const room = Row.room(await start(vault(1))), half = Math.floor(room / 2);
    const pack = 'Item pack "a backpack" is backpack at vault.';
    const packed = await start(vault(half + 1, pack));
    expect(Object.entries(Row.stakes(packed))).toContainEqual([pile, undefined]);
    const slow = await start(vault(half + 1, `Kind slab_kind "a slab" is treasure worth 1 weighing ${room + 1}.
      Item slab "a slab" is slab_kind at vault.`));
    await slow.perform(slow.campaign.offered().find(o => o.id.startsWith('take_item(party,t__slab,'))!.id);
    slow.look();
    expect(Object.entries(Row.stakes(slow))).toContainEqual([pile, undefined]);
  });
  it('is beside a lamp on a counter where the company has no oil, and not where it has', async () => {
    const shop = `
      Place shop "the shop" is room.
      Person mabel "Mabel" at shop { Role "a chandler". Peaceable. Sells lantern for 7 coin from 2. }
      Company party "You" of 1 at shop.
      Goal false.`;
    const lamp = async (...gear: string[]) => {
      const t = await start(shop, ...gear);
      t.journey.coin(20);
      for (const press of ['focus:talk:t__mabel', 'focus:trade:on']) { await Played.perform(t.session, press); }
      const { question } = QuestionAsked.drawn(t.session, { screen: t.look().screen, leaf: t.leaf });
      return ChoicePrice.beside(question.talk!.rows.find(r => /lantern/.test(r.label))!);
    };
    const lit = 'a light; it burns lamp oil';
    expect([await lamp(), await lamp('lamp_oil')]).toEqual([`${lit} · you have no oil`, lit]);
  });
});
