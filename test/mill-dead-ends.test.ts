import { describe, expect, it } from 'bun:test';
import { MillWalk } from './support/mill-walk';

// The mill at the ford walked whole (MillWalk) by one who knows nothing: from every state its water, its ways, its
// cage and Morrow's word can come to, a way out is left, and the page has something to do (the lead, 28 December: "No
// dead ends, proved"; DR-390, OR-11019). By one who knows all there is to learn of him: test/mill-dead-ends-b. Its
// known corners are on every push (test/mill-water). Aled is parted with here, and not in the other walk: who knows
// nothing has the fewest ways out, and what is learned only adds to them (OR-14251).
describe('the mill walked whole', () => {
  it('leaves a way out, and something to do, from every state, knowing nothing', async () => {
    const walk = await MillWalk.whole('nothing');
    expect(walk.deadEnds).toEqual([]);
    expect(walk.idlePages).toEqual([]);
    expect(walk.rooms).toEqual(['bank', 'cellar', 'loft', 'pen', 'pit', 'road', 'stones', 'wheelpit', 'yard']);
  }, 3_000_000);
});
