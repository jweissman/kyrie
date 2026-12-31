import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HexLand } from '../../web/reader/hex-land';

// A road's sign on the map stands where the company does on that road: at its crossing, where it has one, and not half
// way along (OR-13853: the bridge over the Deepwater was signed two hexes from the river). And a road known by its look
// until it is named is a road still, with a milestone, and no ruin (OR-13854). A country of nine hexes by three, a road
// of nine hexes between two towns and its bridge at the third.
const W = 9, H = 3, bridge = 11, lode = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const country = () => Tiny.start(`
    Place region "the Reedlands" is region.
    Place hithe "Hithe" is settlement within region.
    Place green "the green" is room within hithe outdoors.
    Place far "Sallow" is settlement within region.
    Place cross "the cross" is room within far outdoors.
    Place lane "the road to Sallow" is wilderness within region.
    Entity span_named: fact "the bridge over the Lode".
    Place span "the bridge over the Lode" is room within lane outdoors seen as "a road" until span_named.
    Passage outward "the road" is road between green and span taking 1 hour.
    Passage onward "the road on" is road between span and cross taking 2 hours.
    Company party "You" of 1 at green.
    Goal false.`, { horizon: [], chart: { width: W, height: H, cover: '.'.repeat(W * H), rivers: [[2, bridge, 20]],
  roads: { span: lode }, rooms: { span: bridge }, parts: {}, places: { hithe: 9, far: 17 } } });

describe('a road on the map', () => {
  it('is signed at its crossing, where the company stands on it, by a milestone', async () => {
    const t = await country();
    await t.perform('travel:t__span');
    const region = t.screen.region!, land = region.land!, mark = land.marks.find(m => m.id === 't__span')!;
    expect([land.here, mark.cell]).toEqual([bridge, bridge]);
    expect(HexLand.draw(region).marks.find(m => m.id === 't__span')!.sign).toBe('stone');
  });
});
