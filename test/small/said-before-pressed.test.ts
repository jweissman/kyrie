import { beforeAll, describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { Burden } from '../../src/rules/burden';
import { Tiny } from '../support/tiny';

// What an act costs besides coin and hours is on its row before it is pressed, not told once it is done
// (impatient-presser-v3-11, 29 December). "Gather up what lies here" took five things, and then "you will go at half
// your pace" (P20). A lamp with no oil for it is the same: test/small/lantern-lit.
// Each on the kernel and the packages it reads (OR-407).
const start = (kyr: string) => Tiny.start(kyr, { horizon: ['belongings'],
  party: [{ name: 'Tilda', raceId: 'human', classId: 'warrior', gear: [] }] as never });
const vault = (weight: number, more = '') => `
  Place vault "the vault" is room.
  Kind rim_kind "a bell-wheel's rim" is treasure worth 6 weighing ${weight}.
  Item rim "a bell-wheel's rim" is rim_kind at vault. Item clapper "a bell-clapper" is rim_kind at vault.
  ${more}
  Company party "You" of 1 at vault.
  Goal false.`;
class Row {
  // What each row of the place stakes, by its words, as every client draws it (Depth.stake).
  static stakes(t: Tiny): (readonly [string, string | undefined])[] {
    const menu = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const pages = [0, 1, 2, 3].flatMap(page => MenuTree.question(menu, { kind: 'place', page })?.place ?? []);
    return pages.flatMap(p => p.rows.map(r => [r.label, p.depths?.[r.id]?.stake] as const));
  }
  static room(t: Tiny): number {
    const c = t.campaign.readout.creatures.find(x => x.id === 't__party_1')!, { catalog } = t.campaign;
    return Burden.capacity(catalog, c) - Burden.load(catalog, c);
  }
}
const pile = 'Gather up what lies here';

describe('what follows from an act', () => {
  let light: Tiny;
  beforeAll(async () => { light = await start(vault(1)); });
  // Each of two things weighs more than half of what there is room for: either can be carried, and not both.
  const heavy = () => Math.floor(Row.room(light) / 2) + 1;
  it('is on the row of a pile that would slow the company, and on none of what it can carry', async () => {
    expect(Row.stakes(light)).toContainEqual([pile, undefined]);
    const t = await start(vault(heavy()));
    expect(Row.stakes(t)).toEqual(expect.arrayContaining([[pile, 'heavy · half your pace'],
      ["Collect a bell-wheel's rim", undefined]]));
    await t.play(pile);
    expect(t.journey.latest).toContain('you will go at half your pace');
  });
  // A pack that lies with the rest carries its share of it; and a company that goes slowly already goes no slower.
  it('counts what a pack among it carries, and is said of a company at its own pace alone', async () => {
    const packed = await start(vault(heavy(), 'Item pack "a backpack" is backpack at vault.'));
    expect(Row.stakes(packed)).toContainEqual([pile, undefined]);
    const slow = await start(vault(heavy(), `Kind slab_kind "a slab" is treasure worth 1 weighing ${3 * heavy()}.
      Item slab "a slab" is slab_kind at vault.`));
    await slow.perform(slow.campaign.offered().find(o => o.id.startsWith('take_item(party,t__slab,'))!.id);
    slow.look();
    expect(Row.stakes(slow)).toContainEqual([pile, undefined]);
  });
});
