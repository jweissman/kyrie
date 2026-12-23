import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { LandModel } from '../../src/presentation/land-model';
import { LandWalk } from '../../src/presentation/land-walk';
import { JourneyCourse } from '../../web/reader/journey-course';

// Every hex a journey goes over is lit when it is made, and what the company knows is joined from where it set out to
// where it came (the owner, 28 December: "not all terrain getting illuminated as we travel, leaving gaps between the
// source and destination -- so how did we actually get there?"; OR-10760). A wood of nine stretches by five, a trail
// through it in one leg from its edge to its far pool, eight hexes, and a sunk way under it to a cell.
const W = 9, H = 5, edge = 18, pool = 26, hithe = 0;
const wood = () => Tiny.start(`
    Place region "the Reedlands" is region.
    Place home "Hithe" is settlement within region at 0, 0.
    Place green "the green" is room within home at 0, 0 outdoors.
    Place wild "Longwood" is wilderness within region at 3, 2.
    Place rim "the edge of Longwood" is room within wild at 0, 2 outdoors.
    Place mere "the far pool" is room within wild at 8, 2 outdoors.
    Place bank "the bank over the pool" is room within wild at 8, 3 outdoors.
    Passage in_way "the wood path" is path between green and rim taking 30 minutes.
    Passage trail "the long trail" is track between rim and mere taking 4 hours.
    Passage up "the bank path" is track between mere and bank taking 10 minutes.
    Company party "You" of 1 at green.
    Goal false.`, { horizon: [], chart: { width: W, height: H, cover: 'w'.repeat(W * H), rivers: [], roads: {},
  parts: {}, places: { home: hithe, wild: 22, rim: edge, mere: pool } } });
const joined = (t: Tiny, from: number, to: number): boolean => {
  const land = t.screen.region!.land!, known = new Set(land.known), met = new Set([from]);
  for (let ring = [from]; ring.length;) {
    ring = ring.flatMap(c => LandModel.round(land, c)).filter(c => known.has(c) && !met.has(c) && !!met.add(c));
  }
  return met.has(to);
};

describe('the land along the way travelled', () => {
  it('is lit from end to end of a trail walked in one leg, the hexes the map draws walked and those beside them', async () => {
    const t = await wood();
    await t.perform('travel:t__rim');
    const before = { screen: t.screen }, known = new Set(t.screen.region!.land!.known);
    // The far end, and the country between, not known before it is walked.
    expect([20, 22, 24, pool].filter(c => known.has(c))).toEqual([]);
    await t.perform('travel:t__mere');
    expect(t.where()).toBe('t__mere');
    const land = t.screen.region!.land!;
    expect(joined(t, hithe, pool)).toBe(true);
    const walked = [edge, ...LandWalk.between(land, edge, pool), pool];
    expect(walked).toEqual([18, 19, 20, 21, 22, 23, 24, 25, 26]);
    expect(walked.filter(c => !land.known.includes(c))).toEqual([]);
    // What the page draws walked is what is lit.
    const drawn = JourneyCourse.of(before as never, { screen: t.screen, travel: { arrived: true,
      legs: [{ id: 't__mere' }] } } as never);
    expect(drawn).toEqual(walked);
  });
  it('is not lit for a trail whose far end the company has not come to, nor by a room of the wood with no hex', async () => {
    const t = await wood();
    await t.perform('travel:t__rim');
    const known = t.screen.region!.land!.known;
    expect(known.filter(c => c % W > 1)).toEqual([]);
    await t.perform('travel:t__mere');
    const at = t.screen.region!.land!.known;
    await t.perform('travel:t__bank');
    expect(t.screen.region!.land!.known).toEqual(at);
  });
});
