import { describe, expect, it } from 'bun:test';
import { Journey } from '../../src/session/journey';
import { WaysFound } from '../../src/session/ways-found';
import { Tiny } from '../support/tiny';

// One search for the ways to many places (WaysFound.of): each the way Journey.way gives it, the shortest by the
// passages a company can take, and a place with no way left out. The curious player had searched the whole world
// again for every room not yet seen with no way to it, 800 ms a step in a province (the adventures played census,
// 50 minutes a night).
describe('the ways to many places, found at once', () => {
  it('gives each place its shortest way, as one search for it would, and leaves out a place with no way', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room at 0, 0. Place lane "the lane" is room at 1, 0.
      Place mill "the mill" is room at 2, 0. Place loft "the loft" is room at 2, 1.
      Place isle "the isle" is room at 9, 9.
      Passage arch "the arch" is path between yard and lane. Passage gate "the gate" is path between lane and mill.
      Passage stair "the stair" is path between mill and loft. Passage back "the back way" is path between yard and loft.
      Company party "You" of 1 at yard.`, { horizon: [] });
    const w = t.journey.campaign.world, places = ['t__mill', 't__loft', 't__isle', 't__lane'];
    const ways = WaysFound.of(w, 't__yard', places);
    expect(ways.get('t__lane')).toEqual([['t__arch', 't__lane']]);
    expect(ways.get('t__loft')).toEqual([['t__back', 't__loft']]);
    expect(ways.get('t__mill')).toEqual([['t__arch', 't__lane'], ['t__gate', 't__mill']]);
    expect(ways.has('t__isle')).toBe(false);
    for (const p of places.filter(p => ways.has(p))) { expect(Journey.way(w, 't__yard', p)).toEqual(ways.get(p)!); }
    expect(() => Journey.way(w, 't__yard', 't__isle')).toThrow('No way from t__yard to t__isle');
    expect(Journey.way(w, 't__yard', 't__yard')).toEqual([]);
  });
});
