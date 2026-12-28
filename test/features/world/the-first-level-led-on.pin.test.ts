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
// Led on, even where it ends her: with Hob beside her the mage is led down from the back-stone into a hard fight, said
// to be one on its row, and falls there (DR-397, OR-11133: a company is led to a hard fight it should win).
const led = (h: Hour) => {
  expect(h.round).toEqual([]);
  expect(h.log.filter(l => /\(nothing led\)/.test(l))).toEqual([]);
  const seen = whole(h), after = [...h.places.slice(seen + 1), h.end];
  expect(seen).toBeGreaterThan(0);
  expect(after.some(p => halls(p) || town(p) || !!AdventureCensus.inside(p))).toBe(true);
};
describe('World › The first level led on', () => {
  // Ninety-five moves, not eighty, since 25 December: the beetles of the back-stone are beaten without her falling
  // under them (harm adds up against their gathered bite: OR-11144), so that she goes home, comes back with Thea for
  // the robbers' camp, and has the level whole at her 77th move. A hundred and five since 27 December: a door that
  // leads on into the halls is no way out (OR-12830), so she sees them from the stair foot first, has the level whole
  // at her 88th move, and is home from it by the hundredth. A hundred and eighteen since 28 December: what lies here
  // for the taking is had before the way on, and what it is worth is got for it at the store (OR-13070), so she has the
  // level whole at her 100th move and is home by her 109th.
  it('as a mage: led on from the first level, never twice between two rooms with nothing changed', async () => {
    led(await FirstHour.walk('mage', 118));
  }, 120000);
  // The monk's walk the longer: since the first level pays (OR-7354), the debt is met from it, and the walk goes
  // home to pay it before it has seen the level whole (its back-stone at the 91st move, not the 79th), then led on.
  it('as a monk: led on from the first level, never twice between two rooms with nothing changed', async () => {
    led(await FirstHour.walk('monk', 110));
  }, 120000);
});
