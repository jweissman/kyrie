import { describe, expect, it } from 'bun:test';
import { QuantityPlaces } from '../../scripts/quantity/places';
import type { CampaignEvent } from '../../src/record/command-event';
import { Tiny } from '../support/tiny';

// The world gate reads combats a game day off the first dungeon. A band met some rooms down into it is the dungeon's,
// though the turn began in the cellar above; one that drives the company out was fought where it stood. Read from the
// steps the engine records, as they are written.
const under = `
  Place cellar "the cellar" is room at 0, 0 indoors.
  Place drain "the drain" is room at 1, 0 indoors.
  Place nest "the nest" is room at 2, 0 indoors.
  Passage stair "the stair" is path between cellar and drain.
  Passage shelf "the shelf" is path between drain and nest.
  Company party "You" of 1 at cellar.
  Goal false.`;
const fight = [{ type: 'initiative' }] as unknown as CampaignEvent['combat'];

describe('a turn\'s fights', () => {
  it('are each of the place the company had come to', async () => {
    const t = await Tiny.start(under, { horizon: [] });
    await t.perform('go(t__stair,t__drain)');
    await t.perform('go(t__shelf,t__nest)');
    const [down, on] = t.campaign.history.slice(-2) as [CampaignEvent, CampaignEvent];
    const met = { action: 'attack(party,crawler,t__nest)', changes: [], combat: fight };
    expect(QuantityPlaces.fought('t__cellar', [down, on, met])).toEqual(['t__nest']);
    // Met as the step ends, told with the step.
    expect(QuantityPlaces.fought('t__cellar', [down, { ...on, combat: fight }])).toEqual(['t__nest']);
    expect(QuantityPlaces.fought('t__cellar', [down, on])).toEqual([]);
    // Fled from the nest to the drain, and fought again there.
    const fled = { ...met, changes: down.changes };
    expect(QuantityPlaces.fought('t__nest', [fled, met])).toEqual(['t__nest', 't__drain']);
  });
});
