import { describe, expect, it } from 'bun:test';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { Tiny } from '../support/tiny';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Items } from '../../src/campaign/items';

// A garment clearly worn can be worn, and wearing it does what it is for (the owner, 17 December: "Can you wear all the
// items that are clearly to be worn?"; OR-9861, OR-9862). A cloak goes about the shoulders, and the body reads it:
// whatever cold reaches its wearer, a night on a pass or the breath of a casket, a point of it is turned. In the pack
// it turns nothing.
const cold = [{ id: 'chill', type: 'hazard', name: 'the cold', effect: 'Deal (3) cold damage to ally.' }];
const struck = (inventory: { id: string; definition: string; equipped?: boolean }[]) => {
  const hero = new Content('cloak').createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
  hero.state.inventory = inventory;
  const store = new CreatureStore(ItemCatalog.canon, [hero]), before = store.get('hero').state.hp;
  Items.expose(store, { target: 'hero', ability: 'chill', source: 'chill', seed: 'cloak', entities: cold as never });
  return before - store.get('hero').state.hp;
};

describe('a cloak', () => {
  it('worn, turns a point of the cold that reaches its wearer; in the pack it turns none', () => {
    expect(struck([])).toBe(3);
    expect(struck([{ id: 'c', definition: 'cloak' }])).toBe(3);
    expect(struck([{ id: 'c', definition: 'cloak', equipped: true }])).toBe(2);
  });
  it('is put on from the pack, as any thing worn is', async () => {
    const t = await Tiny.start(`
  Place yard "the yard" is room outdoors.
  Item wrap "a cloak" is cloak at yard.
  Company party "You" of 1 at yard.
  Goal false.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'fighter' }], horizon: ['belongings'] });
    const commands = () => t.journey.choices().map(c => c.command);
    await t.perform(commands().find(c => c?.startsWith('take_item('))!);
    const wear = commands().find(c => c?.startsWith('equip_item(t__wrap'));
    expect(wear).toBeDefined();
    await t.perform(wear!);
    const worn = t.campaign.readout.creatures.find(c => c.id === 't__party_1')!.state.inventory!;
    expect(worn.find(i => i.definition === 'cloak')?.equipped).toBe(true);
  });
});

describe('a ring against the dragon', () => {
  it('points the way until the ring is taken and lets the finder wear it', async () => {
    const key = 'ward-1', p = DeepBelow.extend(DeepPurposes.of(DeepPurposes.order[0]!)!, key);
    const layout = DeepLayouts.make(p, 'bd', key), k = DeepBelow.wardens(p, layout, key)[0]!;
    const entry = k.level.rooms.find(r => r.role === 'fissure')!.id;
    const pool = k.level.rooms.find(r => r.role === 'pool')!.id;
    const lines = DeepBelow.lines(p, layout, key).filter(s => s.includes(`${k.id}_ward`));
    const { sign, item } = k.warden.precaution!;
    const t = await Tiny.start(`
      Place ${entry} "the fissure" is room at 0, 0 outdoors.
      Place ${pool} "the pool" is room at 1, 0 outdoors.
      Place den "the den" is room at 2, 0 outdoors.
      Passage path "a wet crawl" is passage between ${entry} and ${pool}.
      Company party "You" of 1 at ${entry}.
      Person ${k.id} "the wyrm" at den { Role "a wyrm". Species dragon. Lair den. }
      ${lines.join('\n')}
      Goal false.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'fighter' }],
      horizon: ['belongings', 'inhabitants'] });
    expect(JSON.stringify(t.screen)).toContain(sign);
    for (const verb of ['go(', `take_item(t__${k.id}_ward`, `equip_item(t__${k.id}_ward`, 'go(']) {
      await t.perform(t.journey.choices().find(c => c.command?.startsWith(verb))!.command!);
    }
    expect(t.world.one('at', 'party')).toBe(`t__${entry}`);
    expect(t.screen.items.find(i => i.kind === item)?.equipped).toBe(true);
    expect(JSON.stringify(t.screen)).not.toContain(sign);
  });
});
