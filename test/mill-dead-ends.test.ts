import { expect, it } from 'bun:test';
import { MillWalk } from './support/mill-walk';

// The mill at the ford walked whole (MillWalk): from every state its water, its ways, its cage and Morrow's word can
// come to, a way out is left, and the page has something to do (the lead, 28 December: "No dead ends, proved";
// DR-390, OR-11019). Its known corners are on every push (test/small/mill-water).
it('leaves a way out of the mill, and something to do, from every state it can come to', async () => {
  const walk = await MillWalk.whole();
  expect(walk.deadEnds).toEqual([]);
  expect(walk.idlePages).toEqual([]);
  expect(walk.rooms).toEqual(['bank', 'cellar', 'loft', 'pen', 'pit', 'road', 'stones', 'wheelpit', 'yard']);
}, 1_800_000);
