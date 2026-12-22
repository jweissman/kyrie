import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ModuleWriter } from 'kyr-lang';
import { Itineraries } from '../src/presentation/itinerary';
import { BoundSite } from './support/bound-site';

// A place the company has been told the way to is somewhere it can set out for, over the open country as it was told:
// the debt's next old place in a1, Marsh Howe, known by name and by its way, had no journey to it, and the gold was
// lost at the creditor's (R10-17). Known by name alone it is on the map where it is said to stand, and since OR-35
// (the owner, 16 November: "for country you don't know it should offer the shortest visible path") a journey to it is
// laid straight across the country to there, as one is to its way when that is told.
describe('a way told', () => {
  it('is a journey over the open country it was told of', async () => {
    const s = await DrawnWorld.start('a1', { origin: 'debt', party: [{ name: 'X', raceId: 'human', classId: 'warrior' }] },
      NodeBundleSource.shared);
    const c = s.campaign;
    const den = await BoundSite.of('a1', 'den', 'den');
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', 'party', `${den}_named`) }]));
    expect(Itineraries.plan(c, den)?.legs.at(-1)?.to).toBe(den);
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', 'party', `${den}_found`) }]));
    expect(Itineraries.plan(c, den)?.legs.length).toBeGreaterThan(0);
  }, 120000);
});
