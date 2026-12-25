import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { Burden } from '../../src/rules/burden';

// A pack carries (the owner, 17 December: "all items should use usable and useful"; OR-9862): a backpack, a sack, a
// satchel and a pouch each let their bearer carry that much more before the load slows the company (Burden), as a pack
// mule's panniers do. One of a kind is counted: a second pack on the same back carries nothing more.
const party = [{ name: 'Ilse', raceId: 'human' as const, classId: 'fighter' as const }];
const yard = (slab: number) => `
  Place yard "the yard" is room at 0, 0 outdoors.
  Kind slab_kind "a slab of lead" is treasure worth 1 weighing ${slab}.
  Item slab "a slab of lead" is slab_kind at yard.
  Item pack "a backpack" is backpack at yard.
  Company party "You" of 1 at yard.
  Goal false.`;
const laden = (t: Tiny) => t.world.test(ModuleWriter.call('laden', 'party'));
const take = async (t: Tiny, item: string) =>
  t.perform(t.journey.choices().map(c => c.command).find(c => c?.startsWith(`take_item(t__${item}`))!);

describe('a pack', () => {
  it('lets its bearer carry more, one of a kind counted', () => {
    const catalog = ItemCatalog.canon;
    const hero = new Content('pack').createCreature(catalog, 'hero', { raceId: 'human', classId: 'warrior' });
    const carrying = (...kinds: string[]) => {
      hero.state.inventory = kinds.map((definition, i) => ({ id: `i${i}`, definition }));
      return Burden.capacity(catalog, hero);
    };
    const bare = carrying();
    expect(carrying('backpack') - bare).toBe(6);
    expect(carrying('backpack', 'backpack') - bare).toBe(6);
    expect(carrying('backpack', 'sack', 'satchel', 'pouch') - bare).toBe(13);
    expect(carrying('pack_mule') - bare).toBe(30);
  });
  it('taken up, eases a company its load had slowed', async () => {
    const first = await Tiny.start(yard(1), { party, horizon: ['belongings'] });
    const ilse = first.campaign.readout.creatures.find(c => c.id === 't__party_1')!, catalog = first.campaign.catalog;
    // A slab three heavier than she has room for: laden with it, and with the pack (one more to carry, six more
    // room) not.
    const room = Burden.capacity(catalog, ilse) - Burden.load(catalog, ilse);
    const t = await Tiny.start(yard(room + 3), { party, horizon: ['belongings'] });
    expect(laden(t)).toBe(false);
    await take(t, 'slab');
    expect(laden(t)).toBe(true);
    await take(t, 'pack');
    expect(laden(t)).toBe(false);
  });
});
