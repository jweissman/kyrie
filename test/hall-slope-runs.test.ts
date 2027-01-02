import { expect, test } from 'bun:test';
import { HallAside } from '../scripts/survival/hall-aside';

// Whole runs in the hall of the tree by two simple hands (DR-729, OR-14346), by night: so many of the first that two or
// three who are lucky do not move its middle one. One that goes round and round whatever
// comes lives past the kind first minute, and is down in the next three, well short of the sixteenth level; one on the
// same round, that looks a second ahead and turns, comes to that level.
test('who only runs in a ring is down by the fourth minute, and who looks and turns comes to the sixteenth level', async () => {
  const asked = { kind: 'hall-of-the-tree', longest: 330 }, keys = Array.from({ length: 21 }, (_, i) => `run-${i}`);
  const rings = (await HallAside.played({ ...asked, plays: 'circles', keys })).sort((a, b) => a.seconds - b.seconds);
  const [turns] = await HallAside.played({ ...asked, plays: 'weaves', keys: ['run-0'] }), middle = rings[10]!;
  expect(new Set(rings.map(r => r.key)).size).toBe(21);
  expect(rings[0]!.seconds).toBeGreaterThan(60);
  expect(middle.seconds).toBeGreaterThan(110);
  expect(middle.seconds).toBeLessThan(270);
  expect(middle.level).toBeLessThan(15);
  expect(turns!.level).toBeGreaterThanOrEqual(16);
}, 1200000);
