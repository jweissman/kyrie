import { expect, test } from 'bun:test';
import type { Stood } from '../web/arenas/arena-painter';
import { ArenaShelves } from '../web/arenas/arena-shelves';

// A press of a hundred seen from near asked the card for a sheet larger than any it has, and from then on each of them
// was a filled square (OR-14369).
test('however many are drawn and however near, their sheet is one that a card can have', () => {
  const press = (many: number, unit: number): Stood[] => Array.from({ length: many }, (_, i) =>
    ({ id: `${i}`, at: [0, 0], put: [0, 0], unit, tall: 1.7, wide: 0.6 }) as unknown as Stood);
  const [few, near] = [ArenaShelves.within(press(20, 40)), ArenaShelves.within(press(100, 320))];
  expect(few.part).toBe(1);
  expect(near.all).toHaveLength(100);
  expect([near.part < 1, near.tall <= 4096, near.wide <= ArenaShelves.most]).toEqual([true, true, true]);
});
