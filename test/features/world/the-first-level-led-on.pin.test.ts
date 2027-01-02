import { describe, expect, it } from 'bun:test';
import { FirstHour, type Hour } from '../../support/first-hour';
import { AdventureCensus } from '../../../scripts/adventure-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The first level led on (OR-2096). On the
// reference seed, a life come over the hills, made by the engine's own creation and followed by the page's leads alone
// (the honest player), as a mage and as a monk: the barrow's first level seen whole, the page leads on from it, down
// to the halls under it, home to the town, or into an adventure of the hex (OR-8125: the mage, home once and come back
// with Thea for the robbers' camp, the level's last room, goes from it by the old ride to the Lull), and never twice
// between two rooms with nothing happened between. It had led the mage from the forecourt to the back-stone and back,
// then out to the stair and in again, then between the stair and the fallen stones four times over, an ear laid to the
// humming stone on each visit (its listening let go on
// leaving, so that the story's mark had moved); the monk between the hall of the bones and the foot of the stair.
// LedAgain now holds a way taken from a place once with nothing happened since, and counts a change once; and the
// leads agree, so that no way is led again from where it was led at all, for any reason, nothing changed (OR-2430: the
// back-stone and the forecourt each led toward the other, and the stair and the forecourt).
const stair = 'region__s1_ud';
// Whether a place is of the barrow's first level, of the halls under it, or the town's own ground (neither under the
// stones nor in the old woods).
const barrow = (id: string) => id.startsWith(`${stair}_barrow_`);
const halls = (id: string) => id.startsWith(`${stair}_halls_`);
const town = (id: string) => /^region__s1_/.test(id) && !id.startsWith(stair) && !/_wood_/.test(id);
// The move at which the walk had first stood in every room of the first level it ever stood in.
const whole = (h: Hour) => Math.max(...[...new Set(h.places.filter(barrow))].map(p => h.places.indexOf(p)));
// The level's rooms: its mouth, its passage, the cross-chamber, the recess and the back-stone.
const rooms = 5;
const home = (places: readonly string[]) => {
  const seen = new Set(places.filter(barrow));
  const last = Math.max(...[...seen].map(p => places.indexOf(p)));
  return seen.size >= rooms && places.slice(last + 1).some(town);
};
// Led on, even where it ends her: with Hob beside her the mage is led down from the back-stone into a hard fight, said
// to be one on its row, and falls there (DR-397, OR-11133: a company is led to a hard fight it should win).
const led = (h: Hour) => {
  expect(h.round).toEqual([]);
  expect(h.log.filter(l => /\(nothing led\)/.test(l))).toEqual([]);
  const seen = whole(h), after = [...h.places.slice(seen + 1), h.end];
  expect(seen).toBeGreaterThan(0);
  expect(new Set(h.places.filter(barrow)).size).toBeGreaterThanOrEqual(rooms);
  expect(after.some(p => halls(p) || town(p) || !!AdventureCensus.inside(p))).toBe(true);
};
describe('World › The first level led on', () => {
  // Walked until the claim is seen, the level whole and the town's own ground stood on after it, and no further: the
  // walks had been lengthened from eighty moves to a hundred and eighteen as what lies here came to be had on the way
  // (OR-11144, OR-12830, OR-13070), and went on through another adventure once she had been home from a level now
  // whole at her 40th move. The most stays, for a walk that has not seen it.
  it('as a mage: led on from the first level, never twice between two rooms with nothing changed', async () => {
    led(await FirstHour.walk('mage', { most: 118, until: home }));
  }, 120000);
  it('as a monk: led on from the first level, never twice between two rooms with nothing changed', async () => {
    led(await FirstHour.walk('monk', { most: 110, until: home }));
  }, 120000);
});
