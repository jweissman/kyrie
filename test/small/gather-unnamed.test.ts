import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A company of one is not offered what it gathers "for" itself by name ("Gather a handful of dandelion for Wenna", the
// lead's play of 27 November, OR-1781): the name is dropped from the words and kept in the act's id, so that a company
// of two still has one act for each of them.
const willows = `
  Place vale "the vale" is settlement.
  Place bank "the river bank" is room within vale at 0, 0 outdoors.
  Company party "You" of 1 at bank.
  Thing willows "the willows" at bank is scenery { State leaning "Willows lean out over the water.". }
  Initially Assert grows(willows).
  Item bark "some willow bark" is willow_bark in willows.
  Initially Assert crop(bark, willows).
  Goal false.`;
const gathers = (t: Tiny) => t.journey.campaign.available().filter(a => /^Gather /.test(a.name));

describe('what a company gathers', () => {
  it('is said without a name for a company of one', async () => {
    const t = await Tiny.start(willows, { horizon: ['growing'], party: [{ name: 'Wenna', raceId: 'human', classId: 'ranger' }] });
    expect(t.journey.offers('Gather some willow bark')).toBe(true);
    expect(t.journey.offers('Gather some willow bark for Wenna')).toBe(false);
    expect(gathers(t)).toHaveLength(1);
  });
  it('is one act for each member of a company of two', async () => {
    const t = await Tiny.start(willows.replace('of 1 at bank', 'of 2 at bank'), { horizon: ['growing'], party: [
      { name: 'Wenna', raceId: 'human', classId: 'ranger' }, { name: 'Carlin', raceId: 'human', classId: 'thief' }] });
    expect(new Set(gathers(t).map(a => a.id)).size).toBe(2);
  });
});
