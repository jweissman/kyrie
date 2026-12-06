import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Earned } from 'kyr-lang';
import { PlayerView } from '../../src/presentation/player-view';
import { Items } from '../../src/campaign/items';
import type { CreatureStore } from '../../src/creature-store';
import { readFileSync } from 'node:fs';

// The map of the land earned early, by an ordinary act whose consequence the world keeps (the owner, 2 December:
// "openings stay in the hex ... But you could earn a map quickly hopefully — l. 3 should probably just come with one,
// or you could visit a surveyor, or a library etc."; OR-7281): a map bought of one who draws them, and one copied out
// where books are kept, each putting a map of the land in the company's hands (and so earning the world map: Earned),
// each had once (mapHad). No level earns it (the owner, 5 December, OR-7814: under compactification the map is found).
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
const earned = (t: Tiny) => t.world.related('earned', 'party').some(r => r.args[1] === 'the_map');
const act = (t: Tiny, schema: RegExp) => PlayerView.choices(t.campaign).find(r => schema.test(r.choice.id))?.choice.id;
// The world map off (the owner's play of 6 December, R1: "the world map layer should be considered disabled until
// everything is in a single hex"; OR-7895): no surveyor sells a map of the land, none is copied out at a library,
// and a map of the land carried earns nothing (Earned.worldMap).
describe('the map of the land', () => {
  it('is bought of no one who draws them, and copied out at no library, while the world map is off', async () => {
    expect(Earned.worldMap).toBe(false);
    const t = await start(town, warrior(1));
    t.journey.coin(8);
    await t.perform('go(t__stair,t__loft)');
    expect(act(t, /^buy_survey\(/)).toBeUndefined();
    await t.perform('go(t__stair,t__green)');
    await t.perform('go(t__door,t__books)');
    expect(act(t, /^copy_map\(/)).toBeUndefined();
    expect(earned(t)).toBe(false);
  });
  it('is not earned by a map of the land carried', async () => {
    const t = await start(town, warrior(1));
    Items.take((t.campaign as unknown as { creatures: CreatureStore }).creatures, 't__party_1',
      { id: 'found_map', definition: 'map' });
    await t.perform('wait');
    expect(earned(t)).toBe(false);
  });
  // A dead man's map (the dice origin's gear) marks one door in the woods of the hex, not the land (OR-7814).
  it('is not earned by a dead man\'s map carried', async () => {
    const t = await start(town, warrior(1));
    Items.take((t.campaign as unknown as { creatures: CreatureStore }).creatures, 't__party_1',
      { id: 'dead_map', definition: 'dead_mans_map' });
    await t.perform('wait');
    expect(earned(t)).toBe(false);
  });
  it('is earned by no level, the fifth included', async () => {
    const fifth = await start(town, warrior(5));
    await fifth.perform('wait');
    expect({ maps: maps(fifth), earned: earned(fifth) }).toEqual({ maps: 0, earned: false });
  });
});

// No life begins with the map earned (OR-7814): what every origin, calling and background gives a life to carry at its
// beginning, read from the data alone (no world), holds no item Earned counts as a map of the land. The rule the
// multi-seed opening walk had proved, at the cost of a world a life (that walk is the night's: test/canary.json).
const kit = (node: unknown): string[] => {
  if (Array.isArray(node)) { return node.flatMap(kit); }
  if (!node || typeof node !== 'object') { return []; }
  return Object.entries(node).flatMap(([k, v]) => ['gear', 'startingGear', 'otherwise'].includes(k) && Array.isArray(v)
    ? v.filter((g): g is string => typeof g === 'string') : kit(v));
};
const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
describe('a life begun', () => {
  it('carries no map of the land, from any origin, calling or background', () => {
    const library = json('data/origins/library.json') as { origins: string[] };
    const files = [...library.origins.map(f => `data/origins/${f}`), 'data/catalog/classes.json',
      'data/catalog/backgrounds.json'];
    const carried = files.flatMap(f => kit(json(f)).map(g => `${f}: ${g}`));
    expect(carried.length).toBeGreaterThan(10);
    expect(carried.some(c => c.endsWith(': dead_mans_map'))).toBe(true);
    expect(carried.filter(c => Earned.maps.has(c.split(': ')[1]!))).toEqual([]);
  });
});
