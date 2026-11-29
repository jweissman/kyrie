import { describe, expect, it } from 'bun:test';
import { FirstHour, type Hour } from '../../support/first-hour';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The first level led on (OR-2096). On the
// reference seed, a life come over the hills, made by the engine's own creation and followed by the page's leads alone
// (the honest player), in every calling: the barrow's first level seen whole, the page leads on from it, down
// to the halls under it or home to the town, and never twice between two rooms with nothing happened between. It had
// led the mage from the forecourt to the back-stone and back, then out to the stair and in again, then between the
// stair and the fallen stones four times over, an ear laid to the humming stone on each visit (its listening let go on
// leaving, so that the story's mark had moved); the monk between the hall of the bones and the foot of the stair.
// LedAgain now holds a way taken from a place once with nothing happened since, and counts a change once.
const stair = 'region__s1_ud';
// Whether a place is of the barrow's first level, of the halls under it, or the town's own ground (neither under the
// stones nor in the old woods).
const barrow = (id: string) => id.startsWith(`${stair}_barrow_`);
const halls = (id: string) => id.startsWith(`${stair}_halls_`);
const town = (id: string) => /^region__s1_/.test(id) && !id.startsWith(stair) && !/_wood_/.test(id);
// The move at which the walk had first stood in every room of the first level it ever stood in.
const whole = (h: Hour) => Math.max(...[...new Set(h.places.filter(barrow))].map(p => h.places.indexOf(p)));
const led = (h: Hour) => {
  expect(h.round).toEqual([]);
  expect(h.log.filter(l => /\(nothing led\)/.test(l))).toEqual([]);
  const seen = whole(h), after = h.places.slice(seen + 1);
  expect(seen).toBeGreaterThan(0);
  expect(after.some(p => halls(p) || town(p))).toBe(true);
};
// Every calling a life on the reference seed may take (OR-2833: the monk, standing longer once his Martial Arts were
// the SRD's, had been led toward the halls' gallery again after being led back from it, and round the barrow after it
// was seen whole, toward a recess whose way the company had been turned from; the warrior out of the gallery, the
// embalmers' room dreaded at its door, and back toward it from the hall of the bones: OR-3020). A hundred and twenty
// moves: a room turned back from is shunned only while the company is as it was, so that one grown (Thea joined, a
// level gained) is led back to look, and the first level is seen whole later than it was (the mage's robbers' camp,
// once Thea had come along, at the seventy-fourth move; the mystic's light-box at the ninety-second).
describe('World › The first level led on', () => {
  for (const calling of ['mage', 'monk', 'warrior', 'thief', 'ranger', 'mystic']) {
    it(`as a ${calling}: led on from the first level, never twice between two rooms with nothing changed`, async () => {
      led(await FirstHour.walk(calling, 120));
    }, 180000);
  }
});
