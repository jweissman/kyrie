import { describe, expect, it } from 'bun:test';
import { MillWalk } from './support/mill-walk';

// The mill at the ford walked whole (MillWalk): from every state its water, its ways, its cage and Morrow's word can
// come to, a way out is left, and the page has something to do (the lead, 28 December: "No dead ends, proved"; DR-390,
// OR-11019). By one who knows all there is to learn in it of Morrow and is taken for the lord's clerk, so that every
// way with him stands open from the first; and by one who knows nothing, to whom the ways that ask it are shut: read of
// the same walk, by what each state offers once what was learned is taken back. Its known corners are on every push
// (test/mill-water).
describe('the mill walked whole', () => {
  let walked: ReturnType<typeof MillWalk.whole> | undefined;
  const rooms = ['bank', 'cellar', 'loft', 'pen', 'pit', 'road', 'stones', 'wheelpit', 'yard'];
  for (const [taught, knowing] of [[true, 'all that each way with Morrow asks'], [false, 'nothing']] as const) {
    it(`leaves a way out, and something to do, from every state, knowing ${knowing}`, async () => {
      const walk = await (walked ??= MillWalk.whole());
      expect(walk.deadEnds(taught)).toEqual([]);
      expect(walk.idlePages(taught)).toEqual([]);
      expect(walk.rooms(taught)).toEqual(rooms);
    }, 3_000_000);
  }
});
