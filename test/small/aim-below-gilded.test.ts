import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim toward a place under the ground is gilded as one toward the place above it is (OR-1991): an aim toward the
// stair under the fallen stones, not walked to and with no way there told, had gilded nothing from the lane the ride
// to the stones runs from, the slot between the stones being no way the company knew; an aim toward the stones
// themselves had led there. The way down from the place above is known as the aim names the place below.
const ride = (to: string) => `
  Place green "the green" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Place stones "the fallen stones" is room at 2, 0 outdoors.
  Place stair "the stair under the stones" is room at 2, 1 underground 2 down.
  Passage gate "the field gate" is path between green and lane.
  Passage ride "the old ride" is path between lane and stones.
  Passage slot "the slot between the stones" is stair between stones and stair.
  Company party "You" of 1 at lane.
  Objective aim when not been(party, ${to}) toward ${to} "Go to {${to}}.".
  Goal false.`;
const gold = async (to: string) => {
  const t = (await Tiny.start(ride(to), { horizon: ['probing'] })).follow('aim');
  const out = [t.gold.map(g => g.label)];
  if (t.gold[0]) { await t.perform(t.gold[0].command!); out.push(t.gold.map(g => g.label)); }
  return out;
};
describe('an aim toward a place under the ground', () => {
  it('leads in gold to the place above it, and down', async () => {
    expect(await gold('stones')).toEqual([['To the fallen stones'], []]);
    expect(await gold('stair')).toEqual([['To the fallen stones'], [expect.stringMatching(/stair/i)]]);
  });
});
