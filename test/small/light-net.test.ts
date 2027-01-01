import { expect, test } from 'bun:test';
import { LightNet } from '../../scripts/light-net';

// The net of light that water, and leaves after it, are lit by (OR-14215, DR-705) is read over and over each way: so
// there is no seam in it, and no hole, which is seen as a dark disc with a hard edge.
test('the net of light has no seam and no hole: each point is near to those beside it, past its sides too', () => {
  const wide = 96, { rgba } = LightNet.tile(wide);
  const at = (x: number, y: number) => rgba[(y % wide * wide + x % wide) * 4]!;
  let most = 0, least = 255, across = 0;
  for (let y = 0; y < wide; y++) {
    for (let x = 0; x < wide; x++) {
      const step = Math.max(Math.abs(at(x, y) - at(x + 1, y)), Math.abs(at(x, y) - at(x, y + 1)));
      if (x === wide - 1 || y === wide - 1) { across = Math.max(across, step); } else { most = Math.max(most, step); }
      least = Math.min(least, at(x, y));
    }
  }
  expect(least).toBeGreaterThan(0);
  expect(across).toBeLessThanOrEqual(most);
});
