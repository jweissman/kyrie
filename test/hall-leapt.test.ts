import { expect, test } from 'bun:test';
import { HallFalls } from '../web/arenas/hall/hall-falls';
import { HallRats } from '../web/arenas/hall/hall-rats';

// What is seen of one that comes down from the gallery (HallLeaps, OR-14366).
test('one that leaps is seen to come down from over the wall, and lands low on the floor', () => {
  const rats = new HallRats();
  rats.told(new Float32Array([7, 20, 20, 0, 0]));
  rats.does({ kind: 'descends', who: 'rat-7', from: [4, 9], at: [5, 9], lasts: 0.7 });
  rats.told(new Float32Array([7, 5, 9, 0, 0]));
  const rat = rats.all.get(7)!, high = HallFalls.up(rat, false), from = HallRats.seen(rat);
  rats.on(350);
  const middle = HallFalls.up(rat, false), on = HallRats.seen(rat);
  for (let i = 0; i < 23; i++) { rats.on(16); }
  expect(from).toEqual([4, 9]);
  expect(high).toBeGreaterThan(2);
  expect(middle).toBeLessThan(high);
  expect(on[0]).toBeCloseTo(4.5, 1);
  expect([HallRats.seen(rat), HallFalls.up(rat, false), !!rat.crouches]).toEqual([[5, 9], 0, true]);
});
