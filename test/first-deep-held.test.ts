import { describe, expect, it } from 'bun:test';
import { QuantityCountry } from '../scripts/quantity/country';
import { QuantityDungeon } from '../scripts/quantity/dungeon';
import { NoviceCountry } from '../scripts/novice-country';

// Every first dungeon the page's seed pool draws keeps the first dungeon's guarantees (AGENTS.md's starting world: "at
// least two levels of serious resistance, each with a boss and a treasure cache, a companion to recruit there, and gear
// to find near a secure entry"; OR-7353): the pool now draws the Water-Wardens' cisterns, the Delvers' workings, the
// Stone-Singers' halls and the Barrow-Kin's barrow under the old woods (test/first-deep-varies), and each is read as
// the world gate reads a first dungeon (QuantityDungeon), from the reference town, within the town's own hex.
// Four countries assembled whole: CI's suite and the night's, never the push lane's ten seconds.
const pool = ['pufopude', 'talirawe', 'nuvabefu', 'tazegoze'];
describe('the first dungeon under the old woods', () => {
  it.each(pool.map(s => [s]))('holds on %s: two levels held, a companion and a light, food and gear at the stair', async seed => {
    const c = await QuantityCountry.begin(seed), country = NoviceCountry.read(c, seed);
    const deep = QuantityDungeon.all(c, country).find(d => /^region__s1_ud/.test(d.entry));
    expect(deep).toBeDefined();
    expect(deep!.held).toBeGreaterThanOrEqual(2);
    expect(deep!.companion).toBe(true);
    expect(deep!.found).toEqual({ light: true, provisions: true, gear: true });
  }, 120_000);
});

// The coast's first town (settlement archetypes, OR-7590), over a pool of coast seeds, never one world pinned: its deep
// under the headland keeps the first dungeon's guarantees. Its walks are test/features/world/gold-to-the-deep's, its
// texts' properties test/small/fresh-seeds's.
const coasts = ['coast2', 'coast6', 'coast9', 'coast12', 'coast18', 'coast21'];
describe('the coast\'s first town and the deep under its headland', () => {
  it.each(coasts.map(s => [s]))('holds on %s: two levels held, a companion and a light, food and gear at the stair', async seed => {
    const c = await QuantityCountry.begin(seed), country = NoviceCountry.read(c, seed);
    const deep = QuantityDungeon.all(c, country).find(d => /^region__s1_ud/.test(d.entry));
    expect([(deep?.held ?? 0) >= 2, deep?.companion, deep?.found])
      .toEqual([true, true, { light: true, provisions: true, gear: true }]);
  }, 120_000);
});
