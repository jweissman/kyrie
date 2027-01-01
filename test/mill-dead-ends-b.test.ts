import { describe, expect, it } from 'bun:test';
import { MillWalk } from './support/mill-walk';

// The mill at the ford walked whole (test/mill-dead-ends) by one who knows all there is to learn in it of Morrow and is
// taken for the lord's clerk, so that every way with him stands open from the first. It is not walked through a parting
// with Aled: one who knows nothing is, with fewer ways out than here, and finds one from every state (OR-14251).
describe('the mill walked whole, by one who knows it', () => {
  it('leaves a way out, and something to do, from every state, knowing all that each way with Morrow asks', async () => {
    const walk = await MillWalk.whole('all');
    expect(walk.deadEnds).toEqual([]);
    expect(walk.idlePages).toEqual([]);
    expect(walk.rooms).toEqual(['bank', 'cellar', 'loft', 'pen', 'pit', 'road', 'stones', 'wheelpit', 'yard']);
  }, 3_000_000);
});
