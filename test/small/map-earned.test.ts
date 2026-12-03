import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ModuleWriter } from 'kyr-lang';
import { PlayerView } from '../../src/presentation/player-view';

// The map of the land earned early, by an ordinary act whose consequence the world keeps (the owner, 2 December:
// "openings stay in the hex ... But you could earn a map quickly hopefully — l. 3 should probably just come with one,
// or you could visit a surveyor, or a library etc."; OR-7281): a map bought of one who draws them, and one copied out
// where books are kept, each putting a map of the land in the company's hands (and so earning the world map: Earned),
// each had once (mapHad); and the country known by the company's own walking once any of it reaches the third level
// (Earned.drawn), as the lenses are at the fourth, with no rule of the world's asked every time someone joins.
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['belongings', 'care'], ...options });
const town = `
  Place green "the green" is room at 0, 0 outdoors.
  Place loft "Osbert's loft" is room at 1, 0.
  Place books "the reading room" is room at 2, 0.
  Passage stair "the outside stair" is stair between green and loft.
  Passage door "the door" is door between green and books.
  Person osbert "Osbert" at loft { Role "who draws the maps of the country". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert drawsMaps(osbert). Initially Assert library(books).
  Company party "You" of 1 at green.
  Goal false.`;
const warrior = (level: number) => ({ party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level,
  backgroundId: 'soldier' }] });
const maps = (t: Tiny) => t.screen.items.filter(i => i.kind === 'map').length;
const gold = (t: Tiny) => t.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
const earned = (t: Tiny) => t.world.related('earned', 'party').some(r => r.args[1] === 'the_map');
const act = (t: Tiny, schema: RegExp) => PlayerView.choices(t.campaign).find(r => schema.test(r.choice.id))?.choice.id;
describe('the map of the land', () => {
  it('is bought of one who draws them, for five coin, once', async () => {
    const t = await start(town, warrior(1));
    t.journey.coin(8);
    await t.perform('go(t__stair,t__loft)');
    const buy = act(t, /^buy_survey\(/);
    expect(buy).toBe('buy_survey(t__osbert)');
    await t.perform(buy!);
    expect({ maps: maps(t), earned: earned(t), gold: gold(t) }).toEqual({ maps: 1, earned: true, gold: 3 });
    expect(act(t, /^buy_survey\(/)).toBeUndefined();
  });
  it('is copied out where books are kept, once', async () => {
    const t = await start(town, warrior(1));
    expect(act(t, /^copy_map\(/)).toBeUndefined();
    await t.perform('go(t__door,t__books)');
    await t.perform(act(t, /^copy_map\(/)!);
    expect({ maps: maps(t), earned: earned(t) }).toEqual({ maps: 1, earned: true });
    expect(act(t, /^copy_map\(/)).toBeUndefined();
  });
  it('is known by the company\'s own walking at the third level, and not before', async () => {
    const second = await start(town, warrior(2));
    await second.perform('wait');
    expect({ maps: maps(second), earned: earned(second) }).toEqual({ maps: 0, earned: false });
    const third = await start(town, warrior(3));
    await third.perform('wait');
    expect(earned(third)).toBe(true);
    await third.perform('wait');
    expect(earned(third)).toBe(true);
  });
});
