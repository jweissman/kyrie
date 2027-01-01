import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The aim waits for a room to be come to that is known to lie further in, and no way the company knows goes there
// (AimLed.deeper, OR-13146). On the Bridge of Weights in the Numbered House, for the hall past it, the gold had turned
// back to the near end, by which the aim is told; and there, and in the middle again, the House was "still to be
// explored", the far landing a step off and nothing gold.
const house = `
  Place road "the road" is room outdoors.
  Place house "the Numbered House" is site.
  Place near "the near end of the bridge" is room within house indoors.
  Place mid "the middle of the bridge" is room within house indoors.
  Place far "the far landing" is room within house indoors.
  Place hall "the hall that hums" is room within house indoors.
  Passage door "the brass doors" is path between road and near.
  Passage first "the first span" is path between near and mid.
  Passage second "the second span" is path between mid and far.
  Passage stair "the stair" is doorway between far and hall.
  Objective tiers when been(party, near) and not been(party, hall) toward near "A bridge crosses the dark to a hall that hums.".
  Company party "You" of 1 at road.
  Goal false.`;
describe('the way on to a room known to lie further in, by no way the company knows', () => {
  it('goes into what is not yet seen, and never back to the place the aim is told by, once been to', async () => {
    const t = await (await (await Tiny.start(house, { horizon: [], unread: true })).play('>t__near')).follow('tiers');
    expect(t.gold.map(a => a.label)).toEqual(['To the middle of the bridge']);
    await t.play('>t__mid');
    expect(t.gold.map(a => a.label)).toEqual(['To the far landing']);
    expect(t.glance.continuance?.said)
      .toBe('Nothing here is known to hold what your aim waits on: the Numbered House is still to be explored.');
    await t.play('>t__far', '>t__mid');
    expect(t.gold.map(a => a.label)).toEqual(['To the far landing']);
    await t.play('>t__near');
    expect(t.gold.map(a => a.label)).toEqual(['To the far landing']);
  });
});
