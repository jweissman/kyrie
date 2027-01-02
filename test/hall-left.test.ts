import { describe, expect, test } from 'bun:test';
import { HallLeft } from '../src/survival/hall-left';
import { HallSpace } from '../src/survival/hall-space';
import type { Ground, Place } from '../src/survival/hall-types';

const ways = Array.from({ length: 12 }, (_, i) => i * Math.PI / 6);
// A quay, past which is water, which nobody walks on and which stops them; and a wall thinner than one lies aside.
const quay: Ground = { stood: ([x, y], round) => x < 3 - round || x > 4 ? [x, y] : [Math.min(x, 3 - round), y],
  clear: () => true, stopped: ([x]) => x >= 3, deep: ([x]) => x >= 3 ? 2.5 : undefined };
const wall: Ground = { stood: at => at, clear: (a, b) => (a[0] < 3) === (b[0] < 3),
  stopped: ([x]) => x >= 3 && x < 3.2 };

describe('whatever is left by one who falls lies where it can be come to', () => {
  test('a little aside of them on an open floor', () => {
    const open: Ground = { stood: at => at, clear: () => true };
    for (const turn of ways) {
      expect(HallSpace.far(new HallLeft(open, [1, 1], 0.2).at({ turn, aside: 2 }), [1, 1])).toBeCloseTo(2);
    }
  });
  test('not past an edge, from beside it or from out over the water', () => {
    for (const from of [[2.9, 0], [4.5, 1]] as const satisfies Place[]) {
      for (const turn of ways) {
        const [x] = new HallLeft(quay, from, 0.2).at({ turn, aside: 2.5 });
        expect(x).toBeLessThan(3);
        expect(x).toBeGreaterThan(0);
      }
    }
  });
  test('nor in a wall, nor behind one', () => {
    for (const turn of ways) { expect(new HallLeft(wall, [2.7, 0], 0.2).at({ turn, aside: 1 })[0]).toBeLessThan(3); }
  });
});
