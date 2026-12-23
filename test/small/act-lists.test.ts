import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An act and the page after it go through what the world holds a few times over, never once for each row of the page
// (OR-7614: at a first town's green, 65 rows, an act had visited some 390,000 of the world's places, acts, rules and
// ways, 90,000 of them for the town's quarters alone). Counted, never timed: every element of the world's own lists
// visited, for a page of few rows and for one of many, in the same world.
const things = 14;
const kyr = `
  Place green "the green" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Place town "Hythe" is settlement.
  Place yard "the yard" is room within town at 2, 0 outdoors.
  Entity market: quarter "the market".
  Initially Assert inQuarter(yard, market). Initially Assert heartOf(market, yard).
  Passage lane_way "the lane end" is path between green and lane.
  Passage yard_way "the yard gate" is path between green and yard.
  ${[...Array(things).keys()].map(i => `Thing chest${i} "chest ${i}" at yard {
    State shut "Chest ${i} stands shut.". State open "Chest ${i} stands open.".
    Change open${i} "Force the lid of chest ${i}" from shut to open needing brawn. }
    Place house${i} "house ${i}" is room within town at 3, ${i} indoors.
    Passage door${i} "the door of house ${i}" is door between yard and house${i}.`).join('\n')}
  Company party "You" of 1 at green.
  Goal false.`;
const methods = ['filter', 'map', 'some', 'find', 'flatMap', 'every', 'findIndex', 'findLast', 'forEach',
  'reduce'] as const;
// How many times over the world's lists are gone through while something is done: the elements visited, by the length
// of the list each is in. Counted on those lists alone (their own methods and walks), and put back after.
const passes = async (lists: readonly (readonly unknown[])[], work: () => Promise<unknown>) => {
  let over = 0;
  for (const list of lists) {
    const seen = () => { over += 1 / list.length; };
    for (const m of methods) {
      const plain = Array.prototype[m] as (...a: unknown[]) => unknown;
      const value = (asked: (...a: unknown[]) => unknown, ...rest: unknown[]) =>
        plain.call(list, (...a: unknown[]) => { seen(); return asked(...a); }, ...rest);
      Object.defineProperty(list, m, { configurable: true, value });
    }
    Object.defineProperty(list, Symbol.iterator, { configurable: true, value: function* () {
      for (let i = 0; i < list.length; i++) { seen(); yield list[i]; }
    } });
  }
  try { await work(); } finally {
    for (const list of lists) { for (const m of [...methods, Symbol.iterator]) { Reflect.deleteProperty(list, m); } }
  }
  return over;
};

describe('what an act goes through of the world', () => {
  it('is no more for a page of many rows than for one of few', async () => {
    const t = await Tiny.start(kyr, { horizon: ['probing'] }), m = t.campaign.module;
    const lists = [m.entities, m.actions, m.rules ?? [], t.campaign.schemaList,
      t.world.related('connects')].filter(l => l.length);
    // Each place stood in once already, so that what is read once for a world is read.
    await t.play('the lane', 'the green', 'the yard', 'the green');
    const few = await passes(lists, () => t.play('the lane'));
    await t.play('the green');
    const many = await passes(lists, () => t.play('the yard'));
    expect(t.campaign.module).toBe(m);
    expect(t.journey.choices().filter(c => c.command.includes('open')).length).toBeGreaterThanOrEqual(things);
    // As read on 28 December: 3.7 times over and 5.0, where each row had made it 7.4 and 28.6.
    expect(many).toBeLessThan(8);
    expect(many - few).toBeLessThan(4);
  });
});
