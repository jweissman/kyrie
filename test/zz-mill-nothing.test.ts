import { expect, it } from 'bun:test';
import { MillWalk } from './support/mill-walk';
it('walks the mill, nothing', async () => {
  const at = performance.now(), walk = await MillWalk.whole('nothing');
  console.log('ZZ nothing', walk.states.size, walk.edges, Math.round((performance.now() - at) / 1000), JSON.stringify(walk.deadEnds.slice(0, 5)), walk.deadEnds.length, walk.idlePages.length, walk.rooms.join());
  const tell = new Map<string, number>(); for (const k of walk.states.keys()) { const a = k.split(', ').slice(8, 10).join(' '); tell.set(a, (tell.get(a) ?? 0) + 1); }
  console.log('ZZ nothing', JSON.stringify([...tell]));
  expect(walk.states.size).toBeGreaterThan(0);
}, 3_000_000);
